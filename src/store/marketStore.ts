import type { Candle, IndicatorSnapshot, OrderBookSnapshot, TickerQuote, TradePrint } from '../types/market';

type Listener = () => void;

const MAX_TRADES = 60;
const TRADE_FLUSH_MS = 140;
const ALL_QUOTES_THROTTLE_MS = 1200;

/**
 * External market data store isolated from React's root tree and TradingView widget.
 * Components subscribe only to the specific slice they display via useSyncExternalStore.
 * High-velocity trade prints and aggregate market-pulse listeners are throttled to keep 60fps UI performance.
 */
class MarketStore {
  private quotes = new Map<string, TickerQuote>();
  private quoteListeners = new Map<string, Set<Listener>>();
  private allQuoteListeners = new Set<Listener>();
  private quotesRevision = 0;
  private lastAllQuotesNotify = 0;
  private allQuotesTimer: number | null = null;

  private trades: TradePrint[] = [];
  private tradeSymbol: string | null = null;
  private tradeListeners = new Set<Listener>();
  private tradeFlushTimer: number | null = null;
  private tradesDirty = false;

  private candleKey: string | null = null;
  private candleListeners = new Set<Listener>();

  private indicators: IndicatorSnapshot | null = null;
  private indicatorListeners = new Set<Listener>();

  // --- Quotes ---
  subscribeQuote = (tvSymbol: string, listener: Listener): (() => void) => {
    let set = this.quoteListeners.get(tvSymbol);
    if (!set) {
      set = new Set();
      this.quoteListeners.set(tvSymbol, set);
    }
    set.add(listener);
    return () => {
      set?.delete(listener);
      if (set && set.size === 0) {
        this.quoteListeners.delete(tvSymbol);
      }
    };
  };

  subscribeAllQuotes = (listener: Listener): (() => void) => {
    this.allQuoteListeners.add(listener);
    return () => {
      this.allQuoteListeners.delete(listener);
    };
  };

  getQuote = (tvSymbol: string): TickerQuote | undefined => this.quotes.get(tvSymbol);

  getAllQuotes = (): Map<string, TickerQuote> => this.quotes;

  getQuotesRevision = (): number => this.quotesRevision;

  private notifyAllQuotes(immediate = false) {
    this.quotesRevision += 1;
    if (this.allQuoteListeners.size === 0) return;

    if (immediate) {
      if (this.allQuotesTimer !== null) {
        window.clearTimeout(this.allQuotesTimer);
        this.allQuotesTimer = null;
      }
      this.lastAllQuotesNotify = performance.now();
      this.allQuoteListeners.forEach((fn) => fn());
      return;
    }

    const elapsed = performance.now() - this.lastAllQuotesNotify;
    if (elapsed >= ALL_QUOTES_THROTTLE_MS) {
      this.lastAllQuotesNotify = performance.now();
      this.allQuoteListeners.forEach((fn) => fn());
    } else if (this.allQuotesTimer === null) {
      this.allQuotesTimer = window.setTimeout(() => {
        this.allQuotesTimer = null;
        this.lastAllQuotesNotify = performance.now();
        this.allQuoteListeners.forEach((fn) => fn());
      }, ALL_QUOTES_THROTTLE_MS - elapsed);
    }
  }

  upsertQuotes(incoming: TickerQuote[], opts?: { immediateAggregate?: boolean }) {
    if (incoming.length === 0) return;
    const prevSize = this.quotes.size;
    const touched = new Set<string>();
    for (const q of incoming) {
      const prev = this.quotes.get(q.tvSymbol);
      let tickDir: TickerQuote['tickDir'] = 'flat';
      if (prev) {
        if (q.price > prev.price) tickDir = 'up';
        else if (q.price < prev.price) tickDir = 'down';
        else tickDir = prev.tickDir;
      }
      const merged: TickerQuote = {
        ...q,
        weightedAvgPrice: q.weightedAvgPrice ?? prev?.weightedAvgPrice,
        bidPrice: q.bidPrice ?? prev?.bidPrice,
        askPrice: q.askPrice ?? prev?.askPrice,
        tradeCount24h: q.tradeCount24h ?? prev?.tradeCount24h,
        tickDir,
      };
      this.quotes.set(q.tvSymbol, merged);
      touched.add(q.tvSymbol);
    }

    for (const sym of touched) {
      this.quoteListeners.get(sym)?.forEach((fn) => fn());
    }
    if (touched.size > 0) {
      const grew = this.quotes.size > prevSize;
      this.notifyAllQuotes(Boolean(opts?.immediateAggregate || grew));
    }
  }

  markQuotesStale() {
    const touched: string[] = [];
    for (const [sym, q] of this.quotes.entries()) {
      if (q.freshness === 'live') {
        this.quotes.set(sym, { ...q, freshness: 'stale' });
        touched.push(sym);
      }
    }
    for (const sym of touched) {
      this.quoteListeners.get(sym)?.forEach((fn) => fn());
    }
    if (touched.length > 0) {
      this.notifyAllQuotes(true);
    }
  }

  // --- Trade Tape (batched at ~140ms to prevent 50fps React thrashing on volatile pairs) ---
  subscribeTrades = (listener: Listener): (() => void) => {
    this.tradeListeners.add(listener);
    return () => {
      this.tradeListeners.delete(listener);
    };
  };

  getTrades = (): TradePrint[] => this.trades;

  getTradeSymbol = (): string | null => this.tradeSymbol;

  resetTrades(tvSymbol: string | null) {
    this.tradeSymbol = tvSymbol;
    this.trades = [];
    this.tradesDirty = false;
    if (this.tradeFlushTimer !== null) {
      window.clearTimeout(this.tradeFlushTimer);
      this.tradeFlushTimer = null;
    }
    this.tradeListeners.forEach((fn) => fn());
  }

  pushTrade(tvSymbol: string, trade: TradePrint) {
    if (this.tradeSymbol !== tvSymbol) return;
    this.trades = [trade, ...this.trades].slice(0, MAX_TRADES);
    this.tradesDirty = true;
    if (this.tradeListeners.size === 0) return;

    if (this.tradeFlushTimer === null) {
      this.tradeFlushTimer = window.setTimeout(() => {
        this.tradeFlushTimer = null;
        if (!this.tradesDirty) return;
        this.tradesDirty = false;
        this.tradeListeners.forEach((fn) => fn());
      }, TRADE_FLUSH_MS);
    }
  }

  // --- Candles (for indicator calculations & fallback canvas chart) ---
  subscribeCandles = (listener: Listener): (() => void) => {
    this.candleListeners.add(listener);
    return () => {
      this.candleListeners.delete(listener);
    };
  };

  getCandleState = (): {
    key: string | null;
    candles: Candle[];
    loading: boolean;
    error: string | null;
  } => this.candleSnapshot;

  private candleSnapshot: {
    key: string | null;
    candles: Candle[];
    loading: boolean;
    error: string | null;
  } = {
    key: null,
    candles: [],
    loading: false,
    error: null,
  };

  setCandleLoading(key: string) {
    this.candleKey = key;
    this.candleSnapshot = {
      key,
      candles: this.candleSnapshot.key === key ? this.candleSnapshot.candles : [],
      loading: true,
      error: null,
    };
    this.candleListeners.forEach((fn) => fn());
  }

  setCandles(key: string, candles: Candle[]) {
    if (this.candleKey && this.candleKey !== key) return;
    this.candleKey = key;
    this.candleSnapshot = {
      key,
      candles,
      loading: false,
      error: null,
    };
    this.candleListeners.forEach((fn) => fn());
  }

  setCandleError(key: string, error: string) {
    if (this.candleKey && this.candleKey !== key) return;
    this.candleSnapshot = {
      key,
      candles: this.candleSnapshot.key === key ? this.candleSnapshot.candles : [],
      loading: false,
      error,
    };
    this.candleListeners.forEach((fn) => fn());
  }

  // --- Order book (Binance partial depth) ---
  private depth: OrderBookSnapshot | null = null;
  private depthListeners = new Set<Listener>();

  subscribeDepth = (listener: Listener): (() => void) => {
    this.depthListeners.add(listener);
    return () => {
      this.depthListeners.delete(listener);
    };
  };

  getDepth = (): OrderBookSnapshot | null => this.depth;

  setDepth(snapshot: OrderBookSnapshot | null) {
    this.depth = snapshot;
    this.depthListeners.forEach((fn) => fn());
  }

  // --- Indicators ---
  subscribeIndicators = (listener: Listener): (() => void) => {
    this.indicatorListeners.add(listener);
    return () => {
      this.indicatorListeners.delete(listener);
    };
  };

  getIndicators = (): IndicatorSnapshot | null => this.indicators;

  setIndicators(snapshot: IndicatorSnapshot | null) {
    this.indicators = snapshot;
    this.indicatorListeners.forEach((fn) => fn());
  }
}

export const marketStore = new MarketStore();
