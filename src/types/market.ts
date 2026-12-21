export type AssetClass = 'crypto' | 'stocks' | 'forex' | 'indices' | 'commodities';

export type CryptoSector = 'L1' | 'L2' | 'DeFi' | 'AI' | 'Gaming' | 'Meme' | 'Gold';

export type ThemeMode = 'dark' | 'light';

export type TimeframeValue =
  | '1'
  | '3'
  | '5'
  | '15'
  | '30'
  | '60'
  | '120'
  | '240'
  | 'D'
  | 'W'
  | 'M';

export type ChartStyleValue =
  | '1' // Candlestick
  | '9' // Hollow Candle
  | '0' // Bars
  | '2' // Line
  | '3' // Area
  | '8' // Heikin Ashi
  | '10'; // Baseline

export type StudyId =
  | 'SMA'
  | 'EMA'
  | 'RSI'
  | 'MACD'
  | 'BB'
  | 'VWAP'
  | 'VOL';

export type DataFeedSource = 'binance-ws' | 'binance-rest' | 'tv-only' | 'none';

export type DataFreshness = 'live' | 'delayed' | 'stale' | 'unavailable';

export type ConnectionState =
  | 'connecting'
  | 'live-ws'
  | 'live-rest'
  | 'reconnecting'
  | 'rate-limited'
  | 'offline'
  | 'error';

export interface MarketSymbol {
  /** Full TradingView symbol, e.g. BINANCE:BTCUSDT or NASDAQ:AAPL */
  tvSymbol: string;
  /** Display symbol, e.g. BTC/USDT or AAPL */
  display: string;
  /** Human name */
  name: string;
  /** Exchange prefix */
  exchange: string;
  /** Asset category */
  assetClass: AssetClass;
  /** Optional crypto sector classification for market scanning */
  sector?: CryptoSector;
  /** Binance REST/WS symbol if supported (e.g. BTCUSDT) */
  binanceSymbol?: string;
  /** Quote currency (USDT, USD, etc.) */
  quote: string;
  /** Decimal precision hint for display */
  decimals: number;
  /** Whether added manually by the user */
  custom?: boolean;
}

export interface TickerQuote {
  tvSymbol: string;
  price: number;
  open24h: number;
  high24h: number;
  low24h: number;
  change24h: number;
  changePercent24h: number;
  volumeBase24h: number;
  volumeQuote24h: number;
  weightedAvgPrice?: number;
  bidPrice?: number;
  askPrice?: number;
  tradeCount24h?: number;
  updatedAt: number;
  source: DataFeedSource;
  freshness: DataFreshness;
  /** Direction of the latest price change for subtle flash */
  tickDir: 'up' | 'down' | 'flat';
}

export interface TradePrint {
  id: number;
  price: number;
  qty: number;
  quoteQty: number;
  time: number;
  isBuyerMaker: boolean; // true = sell aggression, false = buy aggression
}

export interface OrderBookLevel {
  price: number;
  qty: number;
}

export interface OrderBookSnapshot {
  tvSymbol: string;
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
  updatedAt: number;
}

export interface Candle {
  time: number; // ms epoch open time
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface IndicatorSnapshot {
  symbol: string;
  interval: TimeframeValue;
  candleCount: number;
  lastClose: number;
  computedAt: number;
  sma20: number | null;
  sma50: number | null;
  sma200: number | null;
  ema9: number | null;
  ema21: number | null;
  ema50: number | null;
  rsi14: number | null;
  macd: {
    line: number;
    signal: number;
    histogram: number;
  } | null;
  bollinger: {
    upper: number;
    middle: number;
    lower: number;
    percentB: number;
    bandwidth: number;
  } | null;
  vwap: number | null;
  atr14: number | null;
  stochRsiK: number | null;
  volumeCurrent: number;
  volumeAvg20: number | null;
  volumeRatio: number | null;
}

export type LevelKind = 'support' | 'resistance' | 'target' | 'note';

export interface SavedLevel {
  id: string;
  tvSymbol: string;
  price: number;
  kind: LevelKind;
  label: string;
  createdAt: number;
}

export type AlertCondition = 'above' | 'below';

export interface PriceAlert {
  id: string;
  tvSymbol: string;
  condition: AlertCondition;
  targetPrice: number;
  note: string;
  active: boolean;
  triggeredAt: number | null;
  createdAt: number;
}

export interface UserPreferences {
  version: number;
  theme: ThemeMode;
  activeSymbol: string;
  interval: TimeframeValue;
  chartStyle: ChartStyleValue;
  timezone: string;
  studies: StudyId[];
  showVolume: boolean;
  hideSideToolbar: boolean;
  hideTopToolbar: boolean;
  protectDrawings: boolean;
  alertSoundEnabled: boolean;
  pollIntervalMs: number; // 5000 default; 0 = off
  sidePanelOpen: boolean;
  sidePanelWidth: number;
  watchlistShowVol: boolean;
  bottomPanelOpen: boolean;
  bottomPanelHeight: number;
  watchlist: string[]; // ordered array of tvSymbol
  favorites: string[]; // array of tvSymbol
  recentSymbols: string[]; // last visited tvSymbol list (max 8)
  customSymbols: MarketSymbol[];
  savedLevels: SavedLevel[];
  priceAlerts: PriceAlert[];
}

export type TvScriptStatus =
  | 'idle'
  | 'loading'
  | 'ready'
  | 'error'
  | 'blocked'
  | 'offline';

export interface WidgetTelemetry {
  scriptStatus: TvScriptStatus;
  scriptUrl: string;
  scriptLoadAttempts: number;
  scriptLoadLatencyMs: number | null;
  scriptError: string | null;
  simulateBlocked: boolean;
  widgetMountCount: number;
  activeWidgetId: string | null;
  lastMountAt: number | null;
  lastMountReason: string;
  lastReloadSymbol: string | null;
  lastReloadInterval: string | null;
  pollTickCount: number;
  pollTicksSinceMount: number;
  lastPollAt: number | null;
  lastPollLatencyMs: number | null;
  lastPollError: string | null;
  wsMessageCount: number;
  wsMessagesSinceMount: number;
  lastWsMessageAt: number | null;
  wsReconnectCount: number;
  rateLimitedUntil: number | null;
  connectionState: ConnectionState;
  connectionDetail: string;
}

export type PendingReloadAction =
  | { type: 'symbol'; value: string }
  | { type: 'interval'; value: TimeframeValue }
  | { type: 'theme'; value: ThemeMode }
  | { type: 'chartStyle'; value: ChartStyleValue }
  | { type: 'studies'; value: StudyId[] }
  | { type: 'manual' }
  | { type: 'settings'; label: string };
