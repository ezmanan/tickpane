import type { AssetClass, MarketSymbol } from '../types/market';

export const DEFAULT_SYMBOLS: MarketSymbol[] = [
  // Cryptocurrency (Binance real-time REST + WebSocket supported)
  {
    tvSymbol: 'BINANCE:BTCUSDT',
    display: 'BTC/USDT',
    name: 'Bitcoin / TetherUS',
    exchange: 'BINANCE',
    assetClass: 'crypto',
    binanceSymbol: 'BTCUSDT',
    quote: 'USDT',
    decimals: 2,
  },
  {
    tvSymbol: 'BINANCE:ETHUSDT',
    display: 'ETH/USDT',
    name: 'Ethereum / TetherUS',
    exchange: 'BINANCE',
    assetClass: 'crypto',
    binanceSymbol: 'ETHUSDT',
    quote: 'USDT',
    decimals: 2,
  },
  {
    tvSymbol: 'BINANCE:SOLUSDT',
    display: 'SOL/USDT',
    name: 'Solana / TetherUS',
    exchange: 'BINANCE',
    assetClass: 'crypto',
    binanceSymbol: 'SOLUSDT',
    quote: 'USDT',
    decimals: 2,
  },
  {
    tvSymbol: 'BINANCE:BNBUSDT',
    display: 'BNB/USDT',
    name: 'BNB / TetherUS',
    exchange: 'BINANCE',
    assetClass: 'crypto',
    binanceSymbol: 'BNBUSDT',
    quote: 'USDT',
    decimals: 2,
  },
  {
    tvSymbol: 'BINANCE:XRPUSDT',
    display: 'XRP/USDT',
    name: 'XRP / TetherUS',
    exchange: 'BINANCE',
    assetClass: 'crypto',
    binanceSymbol: 'XRPUSDT',
    quote: 'USDT',
    decimals: 4,
  },
  {
    tvSymbol: 'BINANCE:ADAUSDT',
    display: 'ADA/USDT',
    name: 'Cardano / TetherUS',
    exchange: 'BINANCE',
    assetClass: 'crypto',
    binanceSymbol: 'ADAUSDT',
    quote: 'USDT',
    decimals: 4,
  },
  {
    tvSymbol: 'BINANCE:AVAXUSDT',
    display: 'AVAX/USDT',
    name: 'Avalanche / TetherUS',
    exchange: 'BINANCE',
    assetClass: 'crypto',
    binanceSymbol: 'AVAXUSDT',
    quote: 'USDT',
    decimals: 2,
  },
  {
    tvSymbol: 'BINANCE:LINKUSDT',
    display: 'LINK/USDT',
    name: 'Chainlink / TetherUS',
    exchange: 'BINANCE',
    assetClass: 'crypto',
    binanceSymbol: 'LINKUSDT',
    quote: 'USDT',
    decimals: 3,
  },
  {
    tvSymbol: 'BINANCE:DOGEUSDT',
    display: 'DOGE/USDT',
    name: 'Dogecoin / TetherUS',
    exchange: 'BINANCE',
    assetClass: 'crypto',
    binanceSymbol: 'DOGEUSDT',
    quote: 'USDT',
    decimals: 5,
  },
  {
    tvSymbol: 'BINANCE:SUIUSDT',
    display: 'SUI/USDT',
    name: 'Sui / TetherUS',
    exchange: 'BINANCE',
    assetClass: 'crypto',
    binanceSymbol: 'SUIUSDT',
    quote: 'USDT',
    decimals: 4,
  },
  // Equities (streamed inside TradingView widget; external REST/WS feed not bundled)
  {
    tvSymbol: 'NASDAQ:AAPL',
    display: 'AAPL',
    name: 'Apple Inc.',
    exchange: 'NASDAQ',
    assetClass: 'stocks',
    quote: 'USD',
    decimals: 2,
  },
  {
    tvSymbol: 'NASDAQ:NVDA',
    display: 'NVDA',
    name: 'NVIDIA Corporation',
    exchange: 'NASDAQ',
    assetClass: 'stocks',
    quote: 'USD',
    decimals: 2,
  },
  {
    tvSymbol: 'NASDAQ:MSFT',
    display: 'MSFT',
    name: 'Microsoft Corporation',
    exchange: 'NASDAQ',
    assetClass: 'stocks',
    quote: 'USD',
    decimals: 2,
  },
  {
    tvSymbol: 'NASDAQ:TSLA',
    display: 'TSLA',
    name: 'Tesla, Inc.',
    exchange: 'NASDAQ',
    assetClass: 'stocks',
    quote: 'USD',
    decimals: 2,
  },
  {
    tvSymbol: 'AMEX:SPY',
    display: 'SPY',
    name: 'SPDR S&P 500 ETF Trust',
    exchange: 'AMEX',
    assetClass: 'indices',
    quote: 'USD',
    decimals: 2,
  },
  {
    tvSymbol: 'NASDAQ:QQQ',
    display: 'QQQ',
    name: 'Invesco QQQ Trust (Nasdaq-100)',
    exchange: 'NASDAQ',
    assetClass: 'indices',
    quote: 'USD',
    decimals: 2,
  },
  // Forex
  {
    tvSymbol: 'FX:EURUSD',
    display: 'EUR/USD',
    name: 'Euro / U.S. Dollar',
    exchange: 'FX',
    assetClass: 'forex',
    quote: 'USD',
    decimals: 5,
  },
  {
    tvSymbol: 'FX:GBPUSD',
    display: 'GBP/USD',
    name: 'British Pound / U.S. Dollar',
    exchange: 'FX',
    assetClass: 'forex',
    quote: 'USD',
    decimals: 5,
  },
  {
    tvSymbol: 'FX:USDJPY',
    display: 'USD/JPY',
    name: 'U.S. Dollar / Japanese Yen',
    exchange: 'FX',
    assetClass: 'forex',
    quote: 'JPY',
    decimals: 3,
  },
  // Commodities
  {
    tvSymbol: 'TVC:GOLD',
    display: 'XAU/USD',
    name: 'Gold Spot',
    exchange: 'TVC',
    assetClass: 'commodities',
    quote: 'USD',
    decimals: 2,
  },
  {
    tvSymbol: 'TVC:USOIL',
    display: 'WTI OIL',
    name: 'Crude Oil WTI',
    exchange: 'TVC',
    assetClass: 'commodities',
    quote: 'USD',
    decimals: 2,
  },
];

export const DEFAULT_WATCHLIST: string[] = [
  'BINANCE:BTCUSDT',
  'BINANCE:ETHUSDT',
  'BINANCE:SOLUSDT',
  'BINANCE:BNBUSDT',
  'BINANCE:XRPUSDT',
  'BINANCE:LINKUSDT',
  'NASDAQ:NVDA',
  'NASDAQ:AAPL',
  'AMEX:SPY',
  'FX:EURUSD',
  'TVC:GOLD',
];

export const DEFAULT_FAVORITES: string[] = [
  'BINANCE:BTCUSDT',
  'BINANCE:ETHUSDT',
  'BINANCE:SOLUSDT',
];

export const ASSET_CLASS_LABELS: Record<AssetClass, string> = {
  crypto: 'Crypto',
  stocks: 'Stocks',
  forex: 'Forex',
  indices: 'Indices',
  commodities: 'Macro',
};

/** Parse a user-entered custom symbol like "BINANCE:DOTUSDT", "NASDAQ:META", or "DOTUSDT". */
export function parseCustomSymbol(raw: string): MarketSymbol | null {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '');
  if (!cleaned || !/^[A-Z0-9._-]+(:[A-Z0-9._/-]+)?$/.test(cleaned)) {
    return null;
  }

  let exchange = 'BINANCE';
  let ticker = cleaned;

  if (cleaned.includes(':')) {
    const [ex, tk] = cleaned.split(':', 2);
    if (!ex || !tk) return null;
    exchange = ex;
    ticker = tk.replace('/', '');
  } else {
    ticker = cleaned.replace('/', '');
    // Default bare USDT/BUSD/USDC pairs to Binance
    if (!/(USDT|USDC|FDUSD|BTC|ETH)$/.test(ticker)) {
      exchange = 'NASDAQ';
    }
  }

  const tvSymbol = `${exchange}:${ticker}`;
  const isBinance = exchange === 'BINANCE' && /^[A-Z0-9]+(USDT|USDC|FDUSD|BTC|ETH|BNB)$/.test(ticker);
  const quoteMatch = ticker.match(/(USDT|USDC|FDUSD|USD|JPY|EUR|GBP|BTC|ETH)$/);
  const quote = quoteMatch ? quoteMatch[1] : 'USD';
  const base = quoteMatch && ticker.length > quote.length ? ticker.slice(0, -quote.length) : ticker;

  let assetClass: AssetClass = 'stocks';
  if (exchange === 'BINANCE' || exchange === 'COINBASE' || exchange === 'KRAKEN' || exchange === 'BYBIT' || exchange === 'CRYPTO') {
    assetClass = 'crypto';
  } else if (exchange === 'FX' || exchange === 'FX_IDC' || exchange === 'OANDA') {
    assetClass = 'forex';
  } else if (exchange === 'TVC' || exchange === 'COMEX' || exchange === 'NYMEX') {
    assetClass = 'commodities';
  }

  return {
    tvSymbol,
    display: assetClass === 'crypto' || assetClass === 'forex' ? `${base}/${quote}` : ticker,
    name: `${exchange} · ${ticker}`,
    exchange,
    assetClass,
    binanceSymbol: isBinance ? ticker : undefined,
    quote,
    decimals: assetClass === 'forex' ? (quote === 'JPY' ? 3 : 5) : 2,
    custom: true,
  };
}
