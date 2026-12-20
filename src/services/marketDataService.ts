import { TIMEFRAME_MAP } from '../config/chartConfig';
import { APP_ENV } from '../config/env';
import { marketStore } from '../store/marketStore';
import { preferencesStore } from '../store/preferencesStore';
import { telemetryStore } from '../store/telemetryStore';
import type { Candle, MarketSymbol, TickerQuote, TimeframeValue } from '../types/market';
import { computeIndicatorSnapshot } from '../utils/indicators';

const BINANCE_REST_BASE = APP_ENV.binanceRestBase;
const BINANCE_WS_BASE = APP_ENV.binanceWsBase;

interface BinanceTicker24h {
  symbol: string;
  lastPrice: string;
  openPrice: string;
  highPrice: string;
  lowPrice: string;
  priceChange: string;
  priceChangePercent: string;
  volume: string;
  quoteVolume: string;
  weightedAvgPrice: string;
  bidPrice: string;
  askPrice: string;
  count: number;
}

interface BinanceWsTickerPayload {
  e: '24hrTicker';
  s: string;
  c: string;
  o: string;
  h: string;
  l: string;
  p: string;
  P: string;
  v: string;
  q: string;
  w: string;
  b: string;
  a: string;
  n: number;
}

interface BinanceWsAggTradePayload {
  e: 'aggTrade';
  s: string;
  a: number;
  p: string;
  q: string;
  T: number;
  m: boolean;
}

type BinanceKlineTuple = [
  number, // openTime
  string, // open
  string, // high
  string, // low
  string, // close
  string, // volume
  ...unknown[],
];

/**
 * Independent real-time market data service using Binance public REST + WebSocket APIs.
 * Completely decoupled from the TradingView iframe lifecycle.
 * Never fabricates prices — if feeds fail, quotes transition to stale/unavailable honestly.
 */
class MarketDataService {
  private started = false;
  private pollTimer: number | null = null;
  private pollIntervalMs = 5000;
  private ws: WebSocket | null = null;
  private wsReconnectTimer: number | null = null;
  private wsBackoffMs = 1500;
  private wsConnected = false;
  private currentWsKey = '';
  private activeTvSymbol = 'BINANCE:BTCUSDT';
  private activeInterval: TimeframeValue = '15';
  private lastWatchlistKey = '';
  private rateLimitedUntil = 0;
  private abortController: AbortController | null = null;
  private activeCandleKey: string | null = null;
  private unsubPrefs: (() => void) | null = null;
  private onlineHandler = () => this.handleOnlineChange(true);
  private offlineHandler = () => this.handleOnlineChange(false);

  start() {
    if (this.started) return;
    this.started = true;

    window.addEventListener('online', this.onlineHandler);
    window.addEventListener('offline', this.offlineHandler);

    const prefs = preferencesStore.getSnapshot();
    this.pollIntervalMs = prefs.pollIntervalMs;
    this.activeTvSymbol = prefs.activeSymbol;
    this.activeInterval = prefs.interval;
    this.lastWatchlistKey = this.getBinanceWatchlistSymbols().join(',');

    marketStore.resetTrades(this.activeTvSymbol);

    this.unsubPrefs = preferencesStore.subscribe(() => {
      this.handlePrefsChange();
    });

    this.restartPollTimer();
    if (!navigator.onLine) {
      telemetryStore.setConnectionState('offline', 'Browser offline — awaiting network');
      return;
    }

    void this.pollNow();
    void this.fetchActiveCandles();
    this.connectWebSocket();
  }

  stop() {
    if (!this.started) return;
    this.started = false;

    window.removeEventListener('online', this.onlineHandler);
    window.removeEventListener('offline', this.offlineHandler);

    this.unsubPrefs?.();
    this.unsubPrefs = null;

    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    this.closeWebSocket();
    this.abortController?.abort();
    this.abortController = null;
  }

  forcePollAndCandles() {
    if (!this.started) return;
    void this.pollNow();
    void this.fetchActiveCandles();
    if (!this.wsConnected && navigator.onLine) {
      this.wsBackoffMs = 1500;
      this.connectWebSocket();
    }
  }

  private getBinanceWatchlistSymbols(): string[] {
    const prefs = preferencesStore.getSnapshot();
    const set = new Set<string>();
    // Poll all known Binance crypto symbols in one batched REST call so Markets Overview has full live coverage
    for (const meta of preferencesStore.getAllSymbols()) {
      if (meta.binanceSymbol) set.add(meta.binanceSymbol);
    }
    const activeMeta = preferencesStore.findSymbol(prefs.activeSymbol);
    if (activeMeta?.binanceSymbol) set.add(activeMeta.binanceSymbol);
    return Array.from(set).sort();
  }

  private getActiveSymbolMeta(): MarketSymbol | undefined {
    return preferencesStore.findSymbol(this.activeTvSymbol);
  }

  private handlePrefsChange() {
    const prefs = preferencesStore.getSnapshot();
    const symbolChanged = prefs.activeSymbol !== this.activeTvSymbol;
    const intervalChanged = prefs.interval !== this.activeInterval;
    const pollChanged = prefs.pollIntervalMs !== this.pollIntervalMs;
    const nextWatchlistKey = this.getBinanceWatchlistSymbols().join(',');
    const watchlistChanged = nextWatchlistKey !== this.lastWatchlistKey;

    this.activeTvSymbol = prefs.activeSymbol;
    this.activeInterval = prefs.interval;
    this.pollIntervalMs = prefs.pollIntervalMs;
    this.lastWatchlistKey = nextWatchlistKey;

    if (pollChanged) {
      this.restartPollTimer();
    }

    if (symbolChanged) {
      marketStore.resetTrades(this.activeTvSymbol);
      marketStore.setDepth(null);
    }

    if (symbolChanged || intervalChanged) {
      void this.fetchActiveCandles();
    }

    if (symbolChanged || watchlistChanged) {
      if (watchlistChanged) {
        void this.pollNow();
      }
      this.connectWebSocket();
    }
  }

  private handleOnlineChange(isOnline: boolean) {
    if (!isOnline) {
      this.closeWebSocket();
      marketStore.markQuotesStale();
      telemetryStore.setConnectionState('offline', 'Network offline — showing last verified quotes');
      return;
    }
    this.wsBackoffMs = 1500;
    telemetryStore.setConnectionState('connecting', 'Network restored — reconnecting feeds…');
    void this.pollNow();
    void this.fetchActiveCandles();
    this.connectWebSocket();
  }

  private restartPollTimer() {
    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.pollIntervalMs > 0) {
      this.pollTimer = window.setInterval(() => {
        if (!navigator.onLine) return;
        void this.pollNow();
        // Refresh klines softly alongside the 5s dashboard heartbeat for live indicator values
        void this.fetchActiveCandles({ silent: true });
      }, this.pollIntervalMs);
    }
  }

  private async pollNow() {
    const binanceSyms = this.getBinanceWatchlistSymbols();
    if (binanceSyms.length === 0) return;

    if (Date.now() < this.rateLimitedUntil) {
      const waitSec = Math.ceil((this.rateLimitedUntil - Date.now()) / 1000);
      telemetryStore.setConnectionState('rate-limited', `Binance rate limit — retrying in ${waitSec}s`);
      return;
    }

    const encoded = encodeURIComponent(JSON.stringify(binanceSyms));
    const url = `${BINANCE_REST_BASE}/ticker/24hr?symbols=${encoded}`;
    const start = performance.now();

    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (res.status === 429 || res.status === 418) {
        const retryHeader = Number(res.headers.get('Retry-After'));
        const cooldownMs = Number.isFinite(retryHeader) && retryHeader > 0 ? retryHeader * 1000 : 30000;
        this.rateLimitedUntil = Date.now() + cooldownMs;
        telemetryStore.recordPollError(`HTTP ${res.status} rate limit`, this.rateLimitedUntil);
        telemetryStore.setConnectionState(
          'rate-limited',
          `Binance API rate limited (HTTP ${res.status}). Backing off ${Math.round(cooldownMs / 1000)}s.`,
        );
        marketStore.markQuotesStale();
        return;
      }

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = (await res.json()) as BinanceTicker24h[];
      const latency = performance.now() - start;
      const now = Date.now();
      const quotes: TickerQuote[] = data.map((t) => ({
        tvSymbol: `BINANCE:${t.symbol}`,
        price: Number(t.lastPrice),
        open24h: Number(t.openPrice),
        high24h: Number(t.highPrice),
        low24h: Number(t.lowPrice),
        change24h: Number(t.priceChange),
        changePercent24h: Number(t.priceChangePercent),
        volumeBase24h: Number(t.volume),
        volumeQuote24h: Number(t.quoteVolume),
        weightedAvgPrice: Number(t.weightedAvgPrice),
        bidPrice: Number(t.bidPrice),
        askPrice: Number(t.askPrice),
        tradeCount24h: t.count,
        updatedAt: now,
        source: this.wsConnected ? 'binance-ws' : 'binance-rest',
        freshness: 'live',
        tickDir: 'flat',
      }));

      marketStore.upsertQuotes(quotes);
      telemetryStore.recordPollSuccess(latency);

      if (!this.wsConnected) {
        telemetryStore.setConnectionState(
          'live-rest',
          `REST polling active (${this.pollIntervalMs > 0 ? `${this.pollIntervalMs / 1000}s` : 'manual'})`,
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'REST fetch failed';
      telemetryStore.recordPollError(msg);
      if (!this.wsConnected) {
        marketStore.markQuotesStale();
        telemetryStore.setConnectionState(
          navigator.onLine ? 'error' : 'offline',
          `Binance REST unavailable: ${msg}`,
        );
      }
    }
  }

  private async fetchActiveCandles(opts?: { silent?: boolean }) {
    const meta = this.getActiveSymbolMeta();
    if (!meta?.binanceSymbol) {
      this.abortController?.abort();
      this.abortController = null;
      this.activeCandleKey = null;
      marketStore.setIndicators(null);
      marketStore.setCandles('none', []);
      return;
    }

    const tf = TIMEFRAME_MAP[this.activeInterval];
    const key = `${meta.tvSymbol}:${this.activeInterval}`;

    if (Date.now() < this.rateLimitedUntil) {
      return;
    }

    if (!opts?.silent) {
      marketStore.setCandleLoading(key);
    }

    if (this.activeCandleKey !== key) {
      this.abortController?.abort();
    }
    this.activeCandleKey = key;
    const controller = new AbortController();
    this.abortController = controller;

    const url = `${BINANCE_REST_BASE}/klines?symbol=${meta.binanceSymbol}&interval=${tf.binanceInterval}&limit=250`;

    try {
      const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
      if (controller.signal.aborted || this.activeCandleKey !== key) return;
      if (res.status === 429 || res.status === 418) {
        const retryHeader = Number(res.headers.get('Retry-After'));
        const cooldownMs = Number.isFinite(retryHeader) && retryHeader > 0 ? retryHeader * 1000 : 30000;
        this.rateLimitedUntil = Date.now() + cooldownMs;
        marketStore.setCandleError(key, `Rate limited (HTTP ${res.status})`);
        return;
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const rows = (await res.json()) as BinanceKlineTuple[];
      if (controller.signal.aborted || this.activeCandleKey !== key) return;
      const candles: Candle[] = rows.map((r) => ({
        time: r[0],
        open: Number(r[1]),
        high: Number(r[2]),
        low: Number(r[3]),
        close: Number(r[4]),
        volume: Number(r[5]),
      }));

      marketStore.setCandles(key, candles);
      const snapshot = computeIndicatorSnapshot(meta.tvSymbol, this.activeInterval, candles);
      marketStore.setIndicators(snapshot);
    } catch (err) {
      if ((err as DOMException)?.name === 'AbortError') return;
      if (controller.signal.aborted || this.activeCandleKey !== key) return;
      const msg = err instanceof Error ? err.message : 'Kline fetch failed';
      if (!opts?.silent) {
        marketStore.setCandleError(key, msg);
      }
    }
  }

  private connectWebSocket() {
    if (!this.started || !navigator.onLine) return;

    const binanceSyms = this.getBinanceWatchlistSymbols();
    if (binanceSyms.length === 0) {
      this.closeWebSocket();
      return;
    }

    const activeMeta = this.getActiveSymbolMeta();
    const streams: string[] = binanceSyms.map((s) => `${s.toLowerCase()}@ticker`);
    if (activeMeta?.binanceSymbol) {
      streams.push(`${activeMeta.binanceSymbol.toLowerCase()}@aggTrade`);
      streams.push(`${activeMeta.binanceSymbol.toLowerCase()}@depth20@1000ms`);
    }

    const nextKey = streams.sort().join('/');
    if (this.ws && this.currentWsKey === nextKey && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.closeWebSocket();
    this.currentWsKey = nextKey;

    const url = `${BINANCE_WS_BASE}${streams.join('/')}`;
    telemetryStore.setConnectionState('connecting', `Connecting WebSocket (${streams.length} streams)…`);

    try {
      const socket = new WebSocket(url);
      this.ws = socket;

      socket.onopen = () => {
        if (this.ws !== socket) return;
        this.wsConnected = true;
        this.wsBackoffMs = 1500;
        telemetryStore.setConnectionState(
          'live-ws',
          `Live Binance WebSocket (${binanceSyms.length} pairs)`,
        );
      };

      socket.onmessage = (event) => {
        if (this.ws !== socket) return;
        telemetryStore.recordWsMessage();
        try {
          const msg = JSON.parse(event.data as string) as {
            stream: string;
            data: BinanceWsTickerPayload | BinanceWsAggTradePayload;
          };
          const payload = msg.data;
          if (!payload) return;

          if (msg.stream.includes('@depth')) {
            const book = payload as unknown as { bids: [string, string][]; asks: [string, string][] };
            const sym = msg.stream.split('@')[0].toUpperCase();
            if (`BINANCE:${sym}` !== this.activeTvSymbol) return;
            const map = (rows: [string, string][]) =>
              rows.map(([p, q]) => ({ price: Number(p), qty: Number(q) })).filter((l) => l.qty > 0);
            marketStore.setDepth({
              tvSymbol: this.activeTvSymbol,
              bids: map(book.bids),
              asks: map(book.asks),
              updatedAt: Date.now(),
            });
            return;
          }

          if (payload.e === '24hrTicker') {
            marketStore.upsertQuotes([
              {
                tvSymbol: `BINANCE:${payload.s}`,
                price: Number(payload.c),
                open24h: Number(payload.o),
                high24h: Number(payload.h),
                low24h: Number(payload.l),
                change24h: Number(payload.p),
                changePercent24h: Number(payload.P),
                volumeBase24h: Number(payload.v),
                volumeQuote24h: Number(payload.q),
                weightedAvgPrice: Number(payload.w),
                bidPrice: Number(payload.b),
                askPrice: Number(payload.a),
                tradeCount24h: payload.n,
                updatedAt: Date.now(),
                source: 'binance-ws',
                freshness: 'live',
                tickDir: 'flat',
              },
            ]);
          } else if (payload.e === 'aggTrade') {
            marketStore.pushTrade(`BINANCE:${payload.s}`, {
              id: payload.a,
              price: Number(payload.p),
              qty: Number(payload.q),
              quoteQty: Number(payload.p) * Number(payload.q),
              time: payload.T,
              isBuyerMaker: payload.m,
            });
          }
        } catch {
          // Ignore malformed frame safely
        }
      };

      socket.onerror = () => {
        if (this.ws !== socket) return;
        this.wsConnected = false;
      };

      socket.onclose = () => {
        if (this.ws !== socket) return;
        this.wsConnected = false;
        this.ws = null;
        if (!this.started) return;
        if (!navigator.onLine) {
          telemetryStore.setConnectionState('offline', 'Network offline');
          return;
        }
        telemetryStore.recordWsReconnect();
        const delay = Math.min(30000, this.wsBackoffMs + Math.floor(Math.random() * 500));
        this.wsBackoffMs = Math.min(30000, this.wsBackoffMs * 1.8);
        telemetryStore.setConnectionState(
          'reconnecting',
          `WS disconnected — retry in ${Math.round(delay / 1000)}s (REST active)`,
        );
        if (this.wsReconnectTimer !== null) {
          window.clearTimeout(this.wsReconnectTimer);
        }
        this.wsReconnectTimer = window.setTimeout(() => {
          this.wsReconnectTimer = null;
          this.connectWebSocket();
        }, delay);
      };
    } catch {
      this.wsConnected = false;
      telemetryStore.setConnectionState('live-rest', 'WebSocket unavailable — using REST polling');
    }
  }

  private closeWebSocket() {
    if (this.wsReconnectTimer !== null) {
      window.clearTimeout(this.wsReconnectTimer);
      this.wsReconnectTimer = null;
    }
    if (this.ws) {
      const old = this.ws;
      this.ws = null;
      this.wsConnected = false;
      old.onopen = null;
      old.onmessage = null;
      old.onerror = null;
      old.onclose = null;
      try {
        old.close();
      } catch {
        // Ignore
      }
    }
    this.currentWsKey = '';
  }
}

export const marketDataService = new MarketDataService();
