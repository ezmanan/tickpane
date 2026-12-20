/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_TRADINGVIEW_SCRIPT_URL?: string;
  readonly VITE_BINANCE_REST_BASE?: string;
  readonly VITE_BINANCE_WS_BASE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
