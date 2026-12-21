import { TIMEFRAME_MAP } from '../config/chartConfig';
import { APP_ENV } from '../config/env';
import { demoTradeStore } from '../store/demoTradeStore';
import { marketStore } from '../store/marketStore';
import { preferencesStore } from '../store/preferencesStore';
import { telemetryStore } from '../store/telemetryStore';
import type { Candle, MarketSymbol, TickerQuote, TimeframeValue } from '../types/market';
import { computeIndicatorSnapshot } from '../utils/indicators';

const BINANCE_REST_BASE = APP_ENV.binanceRestBase;
const BINANCE_WS_BASE = APP_ENV.binanceWsBase;
const REST_CHUNK_SIZE = 50;
const MAX_WS_TICKER_STREAMS = 30;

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
 *
 * Architecture & Reliability guarantees:
 * - Completely decoupled from the TradingView iframe lifecycle.
 * - Subscribes WebSocket `@ticker` only to active + watchlist + alerted crypto pairs (<=30 streams)
 *   plus `@aggTrade` and `@depth20@1000ms` for the active pair (~85% lower WS bandwidth/CPU).
 * - Polls all 96+ catalog Binance pairs in chunked REST batches (<=50/req) every 5s.
 * - Automatically isolates invalid custom Binance tickers (HTTP 400) so one typo never breaks the catalog.
 * - Pauses 5s REST polling while the browser tab is hidden and refreshes immediately on return.
 * - Never fabricates prices — if feeds fail, quotes transition to stale/unavailable honestly.
 */
class MarketDataService {
  private started = false;
  private pollTimer: number | null = null;
  private pollInFlight = false;
  private pollIntervalMs = 5000;
  private ws: WebSocket | null = null;
  private wsReconnectTimer: number | null = null;
  private wsBackoffMs = 1500;
  private wsConnected = false;
  private currentWsKey = '';
  private activeTvSymbol = 'BINANCE:BTCUSDT';
  private activeInterval: TimeframeValue = '15';
  private lastWsSymbolsKey = '';
  private lastCatalogSymbolsKey = '';
  private rateLimitedUntil = 0;
  private invalidBinanceSymbols = new Set<string>();
  private abortController: AbortController | null = null;
  private activeCandleKey: string | null = null;
  private unsubPrefs: (() => void) | null = null;
  private unsubDemo: (() => void) | null = null;

  private onlineHandler = () => this.handleOnlineChange(true);
  private offlineHandler = () => this.handleOnlineChange(false);
  private visibilityHandler = () => this.handleVisibilityChange();

  start() {
    if (this.started) return;
    this.started = true;

    window.addEventListener('online', this.onlineHandler);
    window.addEventListener('offline', this.offlineHandler);
    document.addEventListener('visibilitychange', this.visibilityHandler);

    const prefs = preferencesStore.getSnapshot();
    this.pollIntervalMs = prefs.pollIntervalMs;
    this.activeTvSymbol = prefs.activeSymbol;
    this.activeInterval = prefs.interval;
    this.lastWsSymbolsKey = this.getWsTickerSymbols().join(',');
    this.lastCatalogSymbolsKey = this.getAllBinanceCatalogSymbols().join(',');

    marketStore.resetTrades(this.activeTvSymbol);
    marketStore.setDepth(null);

    this.unsubPrefs = preferencesStore.subscribe(() => {
      this.handlePrefsChange();
    });
    this.unsubDemo = demoTradeStore.subscribe(() => {
      const nextWsKey = this.getWsTickerSymbols().join(',');
      if (nextWsKey !== this.lastWsSymbolsKey) {
        this.lastWsSymbolsKey = nextWsKey;
        this.connectWebSocket();
      }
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
    document.removeEventListener('visibilitychange', this.visibilityHandler);

    this.unsubPrefs?.();
    this.unsubPrefs = null;
    this.unsubDemo?.();
    this.unsubDemo = null;

    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    this.closeWebSocket();
    this.abortController?.abort();
    this.abortController = null;
    this.activeCandleKey = null;
  }

  forcePollAndCandles() {
    if (!this.started) return;
    this.invalidBinanceSymbols.clear();
    void this.pollNow();
    void this.fetchActiveCandles();
    if (!this.wsConnected && navigator.onLine) {
      this.wsBackoffMs = 1500;
      this.connectWebSocket();
    }
  }

  /** All known Binance symbols across catalog + custom symbols (for chunked 5s REST polling). */
  private getAllBinanceCatalogSymbols(): string[] {
    const prefs = preferencesStore.getSnapshot();
    const set = new Set<string>();
    for (const meta of preferencesStore.getAllSymbols()) {
      if (meta.binanceSymbol && !this.invalidBinanceSymbols.has(meta.binanceSymbol)) {
        set.add(meta.binanceSymbol);
      }
    }
    const activeMeta = preferencesStore.findSymbol(prefs.activeSymbol);
    if (activeMeta?.binanceSymbol && !this.invalidBinanceSymbols.has(activeMeta.binanceSymbol)) {
      set.add(activeMeta.binanceSymbol);
    }
    return Array.from(set).sort();
  }

  /** Focused real-time WS ticker set: active pair + watchlist + active alert symbols (capped at 30). */
  private getWsTickerSymbols(): string[] {
    const prefs = preferencesStore.getSnapshot();
    const ordered: string[] = [];
    const seen = new Set<string>();

    const pushIfValid = (tvSym: string) => {
      if (ordered.length >= MAX_WS_TICKER_STREAMS) return;
      const meta = preferencesStore.findSymbol(tvSym);
      const bs = meta?.binanceSymbol;
      if (bs && !seen.has(bs) && !this.invalidBinanceSymbols.has(bs)) {
        seen.add(bs);
        ordered.push(bs);
      }
    };

    pushIfValid(prefs.activeSymbol);
    const demo = demoTradeStore.getSnapshot();
    if (demo.enabled) {
      for (const pos of demo.positions) pushIfValid(pos.tvSymbol);
      for (const ord of demo.orders) pushIfValid(ord.tvSymbol);
    }
    for (const tvSym of prefs.watchlist) pushIfValid(tvSym);
    for (const alert of prefs.priceAlerts) {
      if (alert.active) pushIfValid(alert.tvSymbol);
    }
    return ordered.sort();
  }

  private getActiveSymbolMeta(): MarketSymbol | undefined {
    return preferencesStore.findSymbol(this.activeTvSymbol);
  }

  private handlePrefsChange() {
    const prefs = preferencesStore.getSnapshot();
    const symbolChanged = prefs.activeSymbol !== this.activeTvSymbol;
    const intervalChanged = prefs.interval !== this.activeInterval;
    const pollChanged = prefs.pollIntervalMs !== this.pollIntervalMs;
    const nextWsKey = this.getWsTickerSymbols().join(',');
    const nextCatalogKey = this.getAllBinanceCatalogSymbols().join(',');
    const wsSymsChanged = nextWsKey !== this.lastWsSymbolsKey;
    const catalogChanged = nextCatalogKey !== this.lastCatalogSymbolsKey;

    this.activeTvSymbol = prefs.activeSymbol;
    this.activeInterval = prefs.interval;
    this.pollIntervalMs = prefs.pollIntervalMs;
    this.lastWsSymbolsKey = nextWsKey;
    this.lastCatalogSymbolsKey = nextCatalogKey;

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

    if (catalogChanged) {
      void this.pollNow();
    }

    if (symbolChanged || wsSymsChanged) {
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

  private handleVisibilityChange() {
    if (!this.started || !navigator.onLine) return;
    if (!document.hidden) {
      void this.pollNow();
      void this.fetchActiveCandles({ silent: true });
      if (!this.wsConnected) {
        this.wsBackoffMs = 1500;
        this.connectWebSocket();
      }
    }
  }

  private restartPollTimer() {
    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.pollIntervalMs > 0) {
      this.pollTimer = window.setInterval(() => {
        if (!navigator.onLine || document.hidden) return;
        void this.pollNow();
        void this.fetchActiveCandles({ silent: true });
      }, this.pollIntervalMs);
    }
  }

  private async fetchTickerChunk(symbols: string[]): Promise<BinanceTicker24h[]> {
    const encoded = encodeURIComponent(JSON.stringify(symbols));
    const url = `${BINANCE_REST_BASE}/ticker/24hr?symbols=${encoded}`;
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
      throw new Error(`RATE_LIMIT_${res.status}`);
    }

    // If a custom symbol caused HTTP 400 Invalid symbol, isolate invalid custom entries so catalog survives
    if (res.status === 400 && symbols.length > 1) {
      const customSet = new Set(
        preferencesStore
          .getSnapshot()
          .customSymbols.map((s) => s.binanceSymbol)
          .filter((v): v is string => Boolean(v)),
      );
      const validCustom: string[] = [];
      for (const s of symbols) {
        if (!customSet.has(s)) continue;
        try {
          const probe = await fetch(`${BINANCE_REST_BASE}/ticker/price?symbol=${encodeURIComponent(s)}`, {
            cache: 'no-store',
          });
          if (probe.ok) validCustom.push(s);
          else this.invalidBinanceSymbols.add(s);
        } catch {
          this.invalidBinanceSymbols.add(s);
        }
      }
      const cleanBatch = symbols.filter((s) => !this.invalidBinanceSymbols.has(s) || validCustom.includes(s));
      if (cleanBatch.length > 0 && cleanBatch.length < symbols.length) {
        return this.fetchTickerChunk(cleanBatch);
      }
    }

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as BinanceTicker24h[];
  }

  private async pollNow() {
    if (this.pollInFlight) return;
    const binanceSyms = this.getAllBinanceCatalogSymbols();
    if (binanceSyms.length === 0) return;

    if (Date.now() < this.rateLimitedUntil) {
      const waitSec = Math.ceil((this.rateLimitedUntil - Date.now()) / 1000);
      telemetryStore.setConnectionState('rate-limited', `Binance rate limit — retrying in ${waitSec}s`);
      return;
    }

    this.pollInFlight = true;
    const start = performance.now();

    try {
      const chunks: string[][] = [];
      for (let i = 0; i < binanceSyms.length; i += REST_CHUNK_SIZE) {
        chunks.push(binanceSyms.slice(i, i + REST_CHUNK_SIZE));
      }

      const settled = await Promise.all(chunks.map((c) => this.fetchTickerChunk(c)));
      const mergedRows = settled.flat();
      const latency = performance.now() - start;
      const now = Date.now();
      const wsSet = new Set(this.getWsTickerSymbols());

      const quotes: TickerQuote[] = mergedRows.map((t) => ({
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
        source: this.wsConnected && wsSet.has(t.symbol) ? 'binance-ws' : 'binance-rest',
        freshness: 'live',
        tickDir: 'flat',
      }));

      marketStore.upsertQuotes(quotes, { immediateAggregate: true });
      telemetryStore.recordPollSuccess(latency);

      if (!this.wsConnected) {
        telemetryStore.setConnectionState(
          'live-rest',
          `REST polling active (${binanceSyms.length} pairs · ${this.pollIntervalMs > 0 ? `${this.pollIntervalMs / 1000}s` : 'manual'})`,
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'REST fetch failed';
      if (!msg.startsWith('RATE_LIMIT_')) {
        telemetryStore.recordPollError(msg);
        if (!this.wsConnected) {
          marketStore.markQuotesStale();
          telemetryStore.setConnectionState(
            navigator.onLine ? 'error' : 'offline',
            `Binance REST unavailable: ${msg}`,
          );
        }
      }
    } finally {
      this.pollInFlight = false;
    }
  }

  private async fetchActiveCandles(opts?: { silent?: boolean }) {
    const meta = this.getActiveSymbolMeta();
    if (!meta?.binanceSymbol || this.invalidBinanceSymbols.has(meta.binanceSymbol)) {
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

    const url = `${BINANCE_REST_BASE}/klines?symbol=${encodeURIComponent(meta.binanceSymbol)}&interval=${tf.binanceInterval}&limit=250`;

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

    const wsSyms = this.getWsTickerSymbols();
    if (wsSyms.length === 0) {
      this.closeWebSocket();
      return;
    }

    const activeMeta = this.getActiveSymbolMeta();
    const streams: string[] = wsSyms.map((s) => `${s.toLowerCase()}@ticker`);
    if (activeMeta?.binanceSymbol && !this.invalidBinanceSymbols.has(activeMeta.binanceSymbol)) {
      streams.push(`${activeMeta.binanceSymbol.toLowerCase()}@aggTrade`);
      streams.push(`${activeMeta.binanceSymbol.toLowerCase()}@depth20@1000ms`);
    }

    const nextKey = streams.sort().join('/');
    if (
      this.ws &&
      this.currentWsKey === nextKey &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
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
          `Live WS (${wsSyms.length} watchlist) + 5s REST (${this.getAllBinanceCatalogSymbols().length} catalog)`,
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
