import type { AssetClass, MarketSymbol } from '../types/market';

export const DEFAULT_SYMBOLS: MarketSymbol[] = [
  // === Cryptocurrency (28 major Binance Spot pairs — live REST + WebSocket) ===
  { tvSymbol: 'BINANCE:BTCUSDT', display: 'BTC/USDT', name: 'Bitcoin / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'BTCUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:ETHUSDT', display: 'ETH/USDT', name: 'Ethereum / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'ETHUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:SOLUSDT', display: 'SOL/USDT', name: 'Solana / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'SOLUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:BNBUSDT', display: 'BNB/USDT', name: 'BNB / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'BNBUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:XRPUSDT', display: 'XRP/USDT', name: 'XRP / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'XRPUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:ADAUSDT', display: 'ADA/USDT', name: 'Cardano / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'ADAUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:AVAXUSDT', display: 'AVAX/USDT', name: 'Avalanche / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'AVAXUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:LINKUSDT', display: 'LINK/USDT', name: 'Chainlink / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'LINKUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:DOGEUSDT', display: 'DOGE/USDT', name: 'Dogecoin / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'DOGEUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:SUIUSDT', display: 'SUI/USDT', name: 'Sui / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'SUIUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:TRXUSDT', display: 'TRX/USDT', name: 'TRON / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'TRXUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:TONUSDT', display: 'TON/USDT', name: 'Toncoin / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'TONUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:DOTUSDT', display: 'DOT/USDT', name: 'Polkadot / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'DOTUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:LTCUSDT', display: 'LTC/USDT', name: 'Litecoin / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'LTCUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:BCHUSDT', display: 'BCH/USDT', name: 'Bitcoin Cash / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'BCHUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:XLMUSDT', display: 'XLM/USDT', name: 'Stellar / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'XLMUSDT', quote: 'USDT', decimals: 5 },
  { tvSymbol: 'BINANCE:ATOMUSDT', display: 'ATOM/USDT', name: 'Cosmos / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'ATOMUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:NEARUSDT', display: 'NEAR/USDT', name: 'NEAR Protocol / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'NEARUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:APTUSDT', display: 'APT/USDT', name: 'Aptos / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'APTUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:ARBUSDT', display: 'ARB/USDT', name: 'Arbitrum / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'ARBUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:OPUSDT', display: 'OP/USDT', name: 'Optimism / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'OPUSDT', quote: 'USDT', decimals: 4 },
  { tvSymbol: 'BINANCE:INJUSDT', display: 'INJ/USDT', name: 'Injective / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'INJUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:UNIUSDT', display: 'UNI/USDT', name: 'Uniswap / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'UNIUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:AAVEUSDT', display: 'AAVE/USDT', name: 'Aave / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'AAVEUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:FILUSDT', display: 'FIL/USDT', name: 'Filecoin / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'FILUSDT', quote: 'USDT', decimals: 3 },
  { tvSymbol: 'BINANCE:ETCUSDT', display: 'ETC/USDT', name: 'Ethereum Classic / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'ETCUSDT', quote: 'USDT', decimals: 2 },
  { tvSymbol: 'BINANCE:SHIBUSDT', display: 'SHIB/USDT', name: 'Shiba Inu / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'SHIBUSDT', quote: 'USDT', decimals: 8 },
  { tvSymbol: 'BINANCE:PEPEUSDT', display: 'PEPE/USDT', name: 'Pepe / TetherUS', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'PEPEUSDT', quote: 'USDT', decimals: 8 },

  // === Equities (18 major US stocks — live inside TradingView widget) ===
  { tvSymbol: 'NASDAQ:AAPL', display: 'AAPL', name: 'Apple Inc.', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:NVDA', display: 'NVDA', name: 'NVIDIA Corporation', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:MSFT', display: 'MSFT', name: 'Microsoft Corporation', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:TSLA', display: 'TSLA', name: 'Tesla, Inc.', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:AMZN', display: 'AMZN', name: 'Amazon.com, Inc.', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:META', display: 'META', name: 'Meta Platforms, Inc.', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:GOOGL', display: 'GOOGL', name: 'Alphabet Inc. (Class A)', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:NFLX', display: 'NFLX', name: 'Netflix, Inc.', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:AMD', display: 'AMD', name: 'Advanced Micro Devices, Inc.', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:AVGO', display: 'AVGO', name: 'Broadcom Inc.', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:PLTR', display: 'PLTR', name: 'Palantir Technologies Inc.', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:COIN', display: 'COIN', name: 'Coinbase Global, Inc.', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:MSTR', display: 'MSTR', name: 'Strategy (MicroStrategy)', exchange: 'NASDAQ', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NYSE:JPM', display: 'JPM', name: 'JPMorgan Chase & Co.', exchange: 'NYSE', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NYSE:V', display: 'V', name: 'Visa Inc.', exchange: 'NYSE', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NYSE:MA', display: 'MA', name: 'Mastercard Incorporated', exchange: 'NYSE', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NYSE:BRK.B', display: 'BRK.B', name: 'Berkshire Hathaway (Class B)', exchange: 'NYSE', assetClass: 'stocks', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NYSE:XOM', display: 'XOM', name: 'Exxon Mobil Corporation', exchange: 'NYSE', assetClass: 'stocks', quote: 'USD', decimals: 2 },

  // === Forex (14 major & cross currency pairs — live inside TradingView widget) ===
  { tvSymbol: 'FX:EURUSD', display: 'EUR/USD', name: 'Euro / U.S. Dollar', exchange: 'FX', assetClass: 'forex', quote: 'USD', decimals: 5 },
  { tvSymbol: 'FX:GBPUSD', display: 'GBP/USD', name: 'British Pound / U.S. Dollar', exchange: 'FX', assetClass: 'forex', quote: 'USD', decimals: 5 },
  { tvSymbol: 'FX:USDJPY', display: 'USD/JPY', name: 'U.S. Dollar / Japanese Yen', exchange: 'FX', assetClass: 'forex', quote: 'JPY', decimals: 3 },
  { tvSymbol: 'FX:USDCHF', display: 'USD/CHF', name: 'U.S. Dollar / Swiss Franc', exchange: 'FX', assetClass: 'forex', quote: 'CHF', decimals: 5 },
  { tvSymbol: 'FX:AUDUSD', display: 'AUD/USD', name: 'Australian Dollar / U.S. Dollar', exchange: 'FX', assetClass: 'forex', quote: 'USD', decimals: 5 },
  { tvSymbol: 'FX:USDCAD', display: 'USD/CAD', name: 'U.S. Dollar / Canadian Dollar', exchange: 'FX', assetClass: 'forex', quote: 'CAD', decimals: 5 },
  { tvSymbol: 'FX:NZDUSD', display: 'NZD/USD', name: 'New Zealand Dollar / U.S. Dollar', exchange: 'FX', assetClass: 'forex', quote: 'USD', decimals: 5 },
  { tvSymbol: 'FX:EURGBP', display: 'EUR/GBP', name: 'Euro / British Pound', exchange: 'FX', assetClass: 'forex', quote: 'GBP', decimals: 5 },
  { tvSymbol: 'FX:EURJPY', display: 'EUR/JPY', name: 'Euro / Japanese Yen', exchange: 'FX', assetClass: 'forex', quote: 'JPY', decimals: 3 },
  { tvSymbol: 'FX:GBPJPY', display: 'GBP/JPY', name: 'British Pound / Japanese Yen', exchange: 'FX', assetClass: 'forex', quote: 'JPY', decimals: 3 },
  { tvSymbol: 'FX:AUDJPY', display: 'AUD/JPY', name: 'Australian Dollar / Japanese Yen', exchange: 'FX', assetClass: 'forex', quote: 'JPY', decimals: 3 },
  { tvSymbol: 'FX:EURCHF', display: 'EUR/CHF', name: 'Euro / Swiss Franc', exchange: 'FX', assetClass: 'forex', quote: 'CHF', decimals: 5 },
  { tvSymbol: 'FX:EURAUD', display: 'EUR/AUD', name: 'Euro / Australian Dollar', exchange: 'FX', assetClass: 'forex', quote: 'AUD', decimals: 5 },
  { tvSymbol: 'FX:GBPCHF', display: 'GBP/CHF', name: 'British Pound / Swiss Franc', exchange: 'FX', assetClass: 'forex', quote: 'CHF', decimals: 5 },

  // === Indices & Benchmark ETFs (10 global benchmarks) ===
  { tvSymbol: 'AMEX:SPY', display: 'SPY', name: 'SPDR S&P 500 ETF Trust', exchange: 'AMEX', assetClass: 'indices', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:QQQ', display: 'QQQ', name: 'Invesco QQQ Trust (Nasdaq-100)', exchange: 'NASDAQ', assetClass: 'indices', quote: 'USD', decimals: 2 },
  { tvSymbol: 'AMEX:DIA', display: 'DIA', name: 'SPDR Dow Jones Industrial ETF', exchange: 'AMEX', assetClass: 'indices', quote: 'USD', decimals: 2 },
  { tvSymbol: 'AMEX:IWM', display: 'IWM', name: 'iShares Russell 2000 ETF', exchange: 'AMEX', assetClass: 'indices', quote: 'USD', decimals: 2 },
  { tvSymbol: 'SP:SPX', display: 'SPX', name: 'S&P 500 Index', exchange: 'SP', assetClass: 'indices', quote: 'USD', decimals: 2 },
  { tvSymbol: 'NASDAQ:NDX', display: 'NDX', name: 'Nasdaq-100 Index', exchange: 'NASDAQ', assetClass: 'indices', quote: 'USD', decimals: 2 },
  { tvSymbol: 'DJ:DJI', display: 'DJI', name: 'Dow Jones Industrial Average', exchange: 'DJ', assetClass: 'indices', quote: 'USD', decimals: 2 },
  { tvSymbol: 'TVC:DXY', display: 'DXY', name: 'U.S. Dollar Index', exchange: 'TVC', assetClass: 'indices', quote: 'USD', decimals: 3 },
  { tvSymbol: 'TVC:VIX', display: 'VIX', name: 'CBOE Volatility Index', exchange: 'TVC', assetClass: 'indices', quote: 'USD', decimals: 2 },
  { tvSymbol: 'TVC:NI225', display: 'NI225', name: 'Nikkei 225 Index', exchange: 'TVC', assetClass: 'indices', quote: 'JPY', decimals: 2 },

  // === Macro & Commodities (10 major metals, energy, and rates) ===
  { tvSymbol: 'TVC:GOLD', display: 'XAU/USD', name: 'Gold Spot', exchange: 'TVC', assetClass: 'commodities', quote: 'USD', decimals: 2 },
  { tvSymbol: 'TVC:SILVER', display: 'XAG/USD', name: 'Silver Spot', exchange: 'TVC', assetClass: 'commodities', quote: 'USD', decimals: 3 },
  { tvSymbol: 'TVC:USOIL', display: 'WTI OIL', name: 'Crude Oil WTI', exchange: 'TVC', assetClass: 'commodities', quote: 'USD', decimals: 2 },
  { tvSymbol: 'TVC:UKOIL', display: 'BRENT', name: 'Crude Oil Brent', exchange: 'TVC', assetClass: 'commodities', quote: 'USD', decimals: 2 },
  { tvSymbol: 'TVC:NATURALGAS', display: 'NATGAS', name: 'Natural Gas', exchange: 'TVC', assetClass: 'commodities', quote: 'USD', decimals: 3 },
  { tvSymbol: 'TVC:COPPER', display: 'COPPER', name: 'Copper Spot', exchange: 'TVC', assetClass: 'commodities', quote: 'USD', decimals: 3 },
  { tvSymbol: 'TVC:PLATINUM', display: 'XPT/USD', name: 'Platinum Spot', exchange: 'TVC', assetClass: 'commodities', quote: 'USD', decimals: 2 },
  { tvSymbol: 'TVC:US10Y', display: 'US10Y', name: 'U.S. 10-Year Treasury Yield', exchange: 'TVC', assetClass: 'commodities', quote: '%', decimals: 3 },
  { tvSymbol: 'TVC:US02Y', display: 'US02Y', name: 'U.S. 2-Year Treasury Yield', exchange: 'TVC', assetClass: 'commodities', quote: '%', decimals: 3 },
  { tvSymbol: 'TVC:US30Y', display: 'US30Y', name: 'U.S. 30-Year Treasury Yield', exchange: 'TVC', assetClass: 'commodities', quote: '%', decimals: 3 },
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

const KNOWN_FX_PAIRS = new Set([
  'EURUSD', 'GBPUSD', 'USDJPY', 'AUDUSD', 'USDCAD', 'USDCHF', 'NZDUSD',
  'EURGBP', 'EURJPY', 'GBPJPY', 'AUDJPY', 'EURCHF', 'EURAUD', 'GBPCHF',
  'CADJPY', 'CHFJPY', 'NZDJPY', 'GBPAUD', 'GBPCAD', 'EURCAD', 'AUDCAD',
]);

const KNOWN_COMMODITY_ALIASES: Record<string, { tvSymbol: string; display: string; name: string }> = {
  XAUUSD: { tvSymbol: 'TVC:GOLD', display: 'XAU/USD', name: 'Gold Spot' },
  GOLD: { tvSymbol: 'TVC:GOLD', display: 'XAU/USD', name: 'Gold Spot' },
  XAGUSD: { tvSymbol: 'TVC:SILVER', display: 'XAG/USD', name: 'Silver Spot' },
  SILVER: { tvSymbol: 'TVC:SILVER', display: 'XAG/USD', name: 'Silver Spot' },
  XPTUSD: { tvSymbol: 'TVC:PLATINUM', display: 'XPT/USD', name: 'Platinum Spot' },
  PLATINUM: { tvSymbol: 'TVC:PLATINUM', display: 'XPT/USD', name: 'Platinum Spot' },
  USOIL: { tvSymbol: 'TVC:USOIL', display: 'WTI OIL', name: 'Crude Oil WTI' },
  WTI: { tvSymbol: 'TVC:USOIL', display: 'WTI OIL', name: 'Crude Oil WTI' },
  UKOIL: { tvSymbol: 'TVC:UKOIL', display: 'BRENT', name: 'Crude Oil Brent' },
  BRENT: { tvSymbol: 'TVC:UKOIL', display: 'BRENT', name: 'Crude Oil Brent' },
  NATGAS: { tvSymbol: 'TVC:NATURALGAS', display: 'NATGAS', name: 'Natural Gas' },
  COPPER: { tvSymbol: 'TVC:COPPER', display: 'COPPER', name: 'Copper Spot' },
};

const KNOWN_INDEX_ALIASES: Record<string, { tvSymbol: string; display: string; name: string }> = {
  DXY: { tvSymbol: 'TVC:DXY', display: 'DXY', name: 'U.S. Dollar Index' },
  VIX: { tvSymbol: 'TVC:VIX', display: 'VIX', name: 'CBOE Volatility Index' },
  SPX: { tvSymbol: 'SP:SPX', display: 'SPX', name: 'S&P 500 Index' },
  NDX: { tvSymbol: 'NASDAQ:NDX', display: 'NDX', name: 'Nasdaq-100 Index' },
  DJI: { tvSymbol: 'DJ:DJI', display: 'DJI', name: 'Dow Jones Industrial Average' },
};

/** Parse a user-entered custom symbol like "BINANCE:WIFUSDT", "NASDAQ:INTC", "EURUSD", or "XAUUSD". */
export function parseCustomSymbol(raw: string): MarketSymbol | null {
  const cleaned = raw.trim().toUpperCase().replace(/\s+/g, '');
  if (!cleaned || cleaned.length > 32 || !/^[A-Z0-9._-]+(:[A-Z0-9._/-]+)?$/.test(cleaned)) {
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
    const commAlias = KNOWN_COMMODITY_ALIASES[ticker];
    if (commAlias) {
      return {
        tvSymbol: commAlias.tvSymbol,
        display: commAlias.display,
        name: commAlias.name,
        exchange: 'TVC',
        assetClass: 'commodities',
        quote: 'USD',
        decimals: 2,
      };
    }
    const idxAlias = KNOWN_INDEX_ALIASES[ticker];
    if (idxAlias) {
      const [ex] = idxAlias.tvSymbol.split(':');
      return {
        tvSymbol: idxAlias.tvSymbol,
        display: idxAlias.display,
        name: idxAlias.name,
        exchange: ex,
        assetClass: 'indices',
        quote: 'USD',
        decimals: 2,
      };
    }
    if (KNOWN_FX_PAIRS.has(ticker)) {
      exchange = 'FX';
    } else if (!/(USDT|USDC|FDUSD|BTC|ETH)$/.test(ticker)) {
      exchange = 'NASDAQ';
    }
  }

  const tvSymbol = `${exchange}:${ticker}`;
  const isBinance = exchange === 'BINANCE' && /^[A-Z0-9]+(USDT|USDC|FDUSD|BTC|ETH|BNB)$/.test(ticker);
  const quoteMatch = ticker.match(/(USDT|USDC|FDUSD|USD|JPY|EUR|GBP|CHF|CAD|AUD|BTC|ETH)$/);
  const quote = quoteMatch ? quoteMatch[1] : 'USD';
  const base = quoteMatch && ticker.length > quote.length ? ticker.slice(0, -quote.length) : ticker;

  let assetClass: AssetClass = 'stocks';
  if (exchange === 'BINANCE' || exchange === 'COINBASE' || exchange === 'KRAKEN' || exchange === 'BYBIT' || exchange === 'CRYPTO') {
    assetClass = 'crypto';
  } else if (exchange === 'FX' || exchange === 'FX_IDC' || exchange === 'OANDA') {
    assetClass = 'forex';
  } else if (exchange === 'TVC' || exchange === 'COMEX' || exchange === 'NYMEX') {
    assetClass = 'commodities';
  } else if (exchange === 'SP' || exchange === 'DJ') {
    assetClass = 'indices';
  }

  const isMicroMeme = /^(PEPE|SHIB|BONK|FLOKI|BTTC|1000)/.test(base);

  return {
    tvSymbol,
    display: assetClass === 'crypto' || assetClass === 'forex' ? `${base}/${quote}` : ticker,
    name: `${exchange} · ${ticker}`,
    exchange,
    assetClass,
    binanceSymbol: isBinance ? ticker : undefined,
    quote,
    decimals: assetClass === 'forex' ? (quote === 'JPY' ? 3 : 5) : isMicroMeme ? 8 : 2,
    custom: true,
  };
}
