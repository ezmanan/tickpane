# ApexTerm

ApexTerm is a standalone, client-only, TradingView-style charting terminal built with React, TypeScript, and Vite. It pairs the official free TradingView Advanced Chart widget (`tv.js`) with an independent, real-time Binance public market data feed so routine 5-second updates never reload the chart iframe or interrupt drawings.

> **Status:** Client-only v1.0.0 frontend. No backend server, authentication, or order execution is included.

---

## Key Features

- **Official TradingView Advanced Chart integration (`tv.js`)**
  - Lazy-loaded only when the Chart view is opened (`#/markets` does not load `tv.js`).
  - Supports crypto, stocks, forex, indices, and macro/commodities via TradingView symbols.
  - Timeframes: `1m`, `3m`, `5m`, `15m`, `30m`, `1H`, `2H`, `4H`, `1D`, `1W`, `1M`.
  - Chart styles: Candles, Hollow Candles, Bars (OHLC), Line, Area, Heikin Ashi, Baseline.
  - Initial indicator study presets: SMA, EMA, RSI, MACD, Bollinger Bands, VWAP, Volume.
  - Fullscreen toggle, dark/light theme toggle, configurable timezone, and optional drawing/top toolbar visibility.
- **Iframe Refresh Isolation & Drawing Protection**
  - Market data updates live in external stores (`marketStore`, `telemetryStore`) decoupled from `TradingViewChart`.
  - Routine 5-second REST polls and WebSocket ticks never remount or reload the TradingView iframe.
  - Optional **Protect Drawings** toggle prompts before symbol, timeframe, theme, chart type, study, or settings changes recreate the widget.
  - Built-in **Widget Monitor** tab displays mount counts, polls since mount, WebSocket messages since mount, script status, and a blocked-script simulation toggle.
- **Real-Time Public Market Data (Crypto / Binance)**
  - Combined Binance WebSocket stream (`@ticker`, `@aggTrade`, `@depth20@1000ms`) with exponential backoff reconnect.
  - Independent REST polling (`24hr` tickers and `klines`, default 5s, configurable to 10s / 30s / disabled) with HTTP 429/418 rate-limit backoff and offline detection.
  - Zero fabricated prices: if feeds fail or are unavailable, the UI shows stale/unavailable states honestly.
- **Fallback Candlestick Chart**
  - When `s3.tradingview.com/tv.js` is blocked, timed out, or offline, an HTML5 Canvas candlestick chart renders real Binance klines (with volume bars, SMA 20, EMA 9, and OHLCV crosshair legend) for crypto pairs.
- **Analytics & Terminal Panels**
  - **Indicators:** Client-side SMA (20/50/200), EMA (9/21/50), Wilder RSI (14), MACD (12/26/9), Bollinger Bands (20, 2), Session VWAP, and Volume / SMA20 ratio.
  - **Signals:** Rule-based bullish/bearish/neutral summary derived from computed indicators (informational only; not trading advice).
  - **Market Stats:** 24h OHLC, weighted average price, best bid/ask, spread (and bps), base/quote volume, and trade count.
  - **Order Book:** Top 12 bid/ask levels with cumulative size bars and bid/ask imbalance from Binance partial depth.
  - **Recent Trades:** Live aggregated trade tape (`@aggTrade`).
  - **Portfolio:** Honest placeholder stating no authenticated exchange account is connected.
  - **Watchlist / Markets Overview / Local S/R Levels:** Filterable watchlist, favorites, custom TradingView symbol entry (`Ctrl+K` / `Cmd+K`), and `localStorage`-persisted support/resistance notes.

---

## Technology Stack

- **UI Framework:** React 19, TypeScript 5.9 (strict mode)
- **Build Tool:** Vite 8 (with lazy code-splitting for `ChartWorkspace`)
- **Icons:** `lucide-react`
- **State Management:** External stores + `useSyncExternalStore` (minimal re-renders)
- **Styling:** Plain CSS with custom design tokens (`src/styles/tokens.css`)
- **External Data / Charting:** TradingView `tv.js` widget, Binance public REST & WebSocket APIs

---

## Architecture Overview

```text
├── index.html                  # App shell (tv.js intentionally omitted for lazy loading)
├── vite.config.ts              # Vite configuration
├── tsconfig.json               # Strict TypeScript compiler config
├── start.bat / stop.bat        # Optional Windows dev-server launcher scripts
├── .env.example                # Optional public endpoint override template
└── src/
    ├── main.tsx                # React entry point
    ├── App.tsx                 # Top-level layout, routing (#/chart, #/markets), reload guards
    ├── vite-env.d.ts           # Vite import.meta.env type definitions
    ├── config/
    │   ├── env.ts              # Validated public endpoint configuration (VITE_*)
    │   ├── chartConfig.ts      # Timeframes, chart styles, study IDs, timezones, drawing guide
    │   └── symbols.ts          # Default instrument catalog & custom symbol parser
    ├── services/
    │   ├── tvScriptLoader.ts   # Lazy singleton loader for TradingView tv.js + timeout/block handling
    │   └── marketDataService.ts# Independent Binance REST polling & WebSocket manager
    ├── store/
    │   ├── marketStore.ts      # Quotes, klines, depth, trade tape, and indicator snapshots
    │   ├── preferencesStore.ts # localStorage-persisted user preferences & watchlist
    │   └── telemetryStore.ts   # Script load state, mount counters, poll/WS diagnostics
    ├── components/
    │   ├── chart/
    │   │   ├── ChartWorkspace.tsx     # Price strip, toolbar, fallback overlay, chart host
    │   │   ├── TradingViewChart.tsx   # Memoized, isolated tv.js iframe host
    │   │   └── FallbackKlineChart.tsx # Real Binance kline HTML5 Canvas fallback
    │   ├── Header.tsx
    │   ├── WatchlistPanel.tsx         # Watchlist, local S/R levels, and telemetry info
    │   ├── BottomPanel.tsx            # Resizable analytics tabs
    │   ├── PanelViews.tsx             # Order Book, Signals, and Portfolio views
    │   ├── MarketsOverview.tsx        # Lazy route table (#/markets)
    │   ├── SymbolSearchModal.tsx      # Ctrl+K symbol search & custom ticker input
    │   ├── SettingsModal.tsx
    │   ├── ConfirmReloadModal.tsx     # Protect Drawings confirmation modal
    │   └── ErrorBoundary.tsx
    ├── styles/
    │   ├── tokens.css
    │   ├── global.css
    │   └── components.css
    ├── types/
    │   └── market.ts
    └── utils/
        ├── format.ts
        ├── indicators.ts
        └── storage.ts
```

### Data Flow & Iframe Isolation

```text
Binance REST (5s poll) ──┐
                         ├──> marketStore ──> Symbol Strip, Watchlist, Indicators, Order Book, Tape
Binance WebSocket ───────┘         (does NOT re-render TradingViewChart)

User Action (Symbol / TF / Theme / Style / Studies / Manual Reload)
                         └──> [Protect Drawings Gate] ──> TradingViewChart (tv.js iframe)
```

---

## Screenshots

Screenshots are not yet committed to the repository. To add them later, place optimized PNG/WebP images in `docs/screenshots/` and link them here:

- `docs/screenshots/chart-dark.png` — Main charting terminal (dark theme)
- `docs/screenshots/chart-light.png` — Light theme view
- `docs/screenshots/fallback-canvas.png` — Real-data fallback chart when `tv.js` is blocked
- `docs/screenshots/markets-overview.png` — Markets Overview table (`#/markets`)

---

## Getting Started

### Prerequisites

- **Node.js** (LTS recommended; tested with v26.15.1 and npm 11.21.3)
- **Internet access** in the browser to reach TradingView (`s3.tradingview.com`) and Binance public APIs (`api.binance.com`, `stream.binance.com`)

### Installation

```bash
git clone <your-repo-url>
cd <your-repo-directory>
npm install
```

### Environment Variable Configuration (Optional)

No API keys or secrets are required. All public endpoints have safe built-in defaults. To override them locally:

```bash
cp .env.example .env.local
```

Available optional variables (all client-bundled):

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_TRADINGVIEW_SCRIPT_URL` | `https://s3.tradingview.com/tv.js` | Official TradingView widget script (`https://` required) |
| `VITE_BINANCE_REST_BASE` | `https://api.binance.com/api/v3` | Public Binance REST base URL (`https://` required) |
| `VITE_BINANCE_WS_BASE` | `wss://stream.binance.com:9443/stream?streams=` | Public Binance combined WS stream URL (`wss://` required) |

> **Security Warning:** Any variable prefixed with `VITE_` is exposed in the compiled browser bundle. Never place private API keys, exchange secrets, or authentication tokens in `.env` files for this frontend.

### Development & Production Commands

```bash
# Start local dev server (default http://localhost:5173)
npm run dev

# Type-check only
npm run typecheck

# Type-check and build production bundle to dist/
npm run build

# Preview production build locally
npm run preview
```

On Windows, you can also use `start.bat` (launches the dev server and opens `http://localhost:5173`) and `stop.bat` (stops the process listening on port `5173`).

### Backend Setup

Not applicable. This repository is a standalone frontend with no backend service.

---

## API Integration

- **TradingView Widget (`tv.js`):** Loaded lazily via `<script async src="https://s3.tradingview.com/tv.js">` in `src/services/tvScriptLoader.ts`.
- **Binance Public REST API:**
  - `GET /ticker/24hr?symbols=[...]` — 24h ticker snapshot for all configured Binance crypto pairs.
  - `GET /klines?symbol=<PAIR>&interval=<TF>&limit=250` — Candlestick history used for client-side technical indicators and the fallback canvas chart.
- **Binance Public WebSocket API:**
  - `<pair>@ticker` — Live 24h rolling ticker updates for watchlist crypto pairs.
  - `<pair>@aggTrade` — Live aggregated trade prints for the active crypto pair.
  - `<pair>@depth20@1000ms` — Top-20 partial order book snapshots every 1s for the active crypto pair.

All external endpoints are public and unauthenticated. Rate-limit responses (`HTTP 429` / `418`) trigger automatic cooldown backoff honoring `Retry-After` when provided.

---

## Known Limitations

- **Free `tv.js` widget constraints:**
  - There is no supported JS API to change symbol, timeframe, theme, chart style, or studies in-place; those changes recreate the widget iframe.
  - Drawings created inside the TradingView iframe cannot be read or saved to `localStorage` by host-page JavaScript. Persistent server/local drawing storage requires TradingView's licensed Charting Library.
  - Switching symbols via the widget's built-in symbol search does not notify the outer header or Binance feeds; use `Ctrl+K` or the Watchlist to keep them synchronized.
- **Non-crypto quote feeds:** External REST/WS quotes, order book depth, trade tape, computed indicators, and the fallback canvas chart cover Binance crypto pairs only. Stocks, forex, indices, and macro instruments stream live directly inside the TradingView iframe.
- **No trading / portfolio backend:** The Portfolio tab is an explicit placeholder; connecting real balances or submitting orders requires a separate secure backend.
- **No automated test suite or linter configured yet:** Verification currently relies on `tsc --noEmit`, `vite build`, and manual/browser testing.

---

## Roadmap

- Add automated unit tests (indicator math, symbol parsing, storage migration) and Playwright E2E checks.
- Add ESLint + Prettier configuration and GitHub Actions CI workflow.
- Support optional TradingView Charting Library adapter for persistent drawings/layouts (for licensed deployments).
- Connect a separate authenticated backend gateway for portfolio balances, paper trading, and algorithmic order execution.
- Add additional public exchange data adapters (e.g., Coinbase/Kraken) for broader crypto coverage and resilience.

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on local development, code quality, pull requests, and security hygiene.

For reporting vulnerabilities, see [SECURITY.md](SECURITY.md).

---

## License & Third-Party Notices

- **Project license:** No license file has been selected yet. All rights are currently reserved by the repository owner until a `LICENSE` file is added.
- **TradingView:** This project loads the official free TradingView widget script externally from TradingView's servers (`https://s3.tradingview.com/tv.js`) and does **not** redistribute or claim ownership of any TradingView code or trademarks. Usage is subject to TradingView's terms and policies.
- **Binance:** Market data is fetched directly by the user's browser from Binance's public APIs; no exchange affiliation is implied.
- **Dependencies:** All npm packages use permissive open-source licenses (`MIT`, `ISC`, `Apache-2.0`, `BSD-3-Clause`, and dev-only `MPL-2.0` via `lightningcss`).
