const DEFAULT_TV_SCRIPT_URL = 'https://s3.tradingview.com/tv.js';
const DEFAULT_BINANCE_REST_BASE = 'https://api.binance.com/api/v3';
const DEFAULT_BINANCE_WS_BASE = 'wss://stream.binance.com:9443/stream?streams=';

function resolveUrl(raw: string | undefined, allowedPrefixes: string[], fallback: string): string {
  const trimmed = raw?.trim();
  if (!trimmed) return fallback;
  if (allowedPrefixes.some((prefix) => trimmed.startsWith(prefix))) {
    return trimmed;
  }
  return fallback;
}

/**
 * Public, client-safe endpoint configuration.
 * All values may be overridden at build time via VITE_* environment variables.
 * NEVER store API keys, tokens, or private credentials in VITE_* variables.
 */
export const APP_ENV = {
  tvScriptUrl: resolveUrl(
    import.meta.env.VITE_TRADINGVIEW_SCRIPT_URL,
    ['https://'],
    DEFAULT_TV_SCRIPT_URL,
  ),
  binanceRestBase: resolveUrl(
    import.meta.env.VITE_BINANCE_REST_BASE,
    ['https://'],
    DEFAULT_BINANCE_REST_BASE,
  ).replace(/\/+$/, ''),
  binanceWsBase: resolveUrl(
    import.meta.env.VITE_BINANCE_WS_BASE,
    ['wss://'],
    DEFAULT_BINANCE_WS_BASE,
  ),
} as const;
