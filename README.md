<div align="center">

# TickPane

**Institutional-grade, client-only TradingView charting terminal with real-time Binance market data and strict iframe refresh isolation.**

[![Live Demo](https://img.shields.io/badge/Live%20Terminal-charts.mymn.me-2962ff?style=for-the-badge)](https://charts.mymn.me)
[![React 19](https://img.shields.io/badge/React-19.3-61dafb?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 8](https://img.shields.io/badge/Vite-8.4-646cff?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Cloudflare Workers](https://img.shields.io/badge/Hosted%20on-Cloudflare%20Workers-f38020?style=for-the-badge&logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-26a69a?style=for-the-badge)](LICENSE)

**[Open Live Terminal → https://charts.mymn.me](https://charts.mymn.me)** · [Features](#-features) · [Markets Coverage](#-markets-coverage-148-instruments) · [Architecture](#-architecture) · [Shortcuts](#-keyboard-shortcuts) · [Self-Hosting](#-deployment)

</div>

---

## Overview

**TickPane** is a fast, standalone, browser-only charting workspace built for traders and quantitative developers who want an institutional terminal layout powered by the official free **TradingView Advanced Chart widget (`tv.js`)** — without losing drawings or resetting the chart every few seconds.

Most TradingView wrapper sites accidentally remount the chart iframe whenever live price state updates. TickPane solves this by placing all live WebSocket ticks, 5-second REST polls, order book snapshots, trade prints, and technical indicators in isolated external stores (`useSyncExternalStore`) completely decoupled from the `TradingViewChart` component.

> **Client-Only Architecture:** No backend server, no database, no login, and no API keys required. All market data comes directly from public, unauthenticated Binance APIs and TradingView's official widget.

---

## Live Demo

- **Production Terminal:** [https://charts.mymn.me](https://charts.mymn.me)
- **Markets Overview (lazy — does not load `tv.js`):** [https://charts.mymn.me/#/markets](https://charts.mymn.me/#/markets)
- **Shareable Deep Links:** Open any pair & timeframe directly, e.g.
  `https://charts.mymn.me/#/chart?symbol=BINANCE:BTCUSDT&tf=15`

---

## Features

### Charting Engine
- **Official TradingView `tv.js` Advanced Chart widget** — lazy-loaded only when the Chart view opens (`#/markets` keeps `tv.js` unloaded until needed).
- **11 Timeframes:** `1m`, `3m`, `5m`, `15m`, `30m`, `1H`, `2H`, `4H`, `1D`, `1W`, `1M`.
- **7 Chart Types:** Candles, Hollow Candles, Bars (OHLC), Line, Area, Heikin Ashi, Baseline.
- **One-Click Study Presets:** *Trend* (`SMA + EMA + VOL`), *Momentum* (`RSI + MACD + VOL`), *Volatility* (`BB + VWAP + VOL`), and *Clear*, plus individual study toggles.
- **Full TradingView Drawing Suite:** Trend lines, rays, channels, Fibonacci retracement & extension, rectangles/zones, brush, text annotations, ruler/measurement tools (toggleable via the **Drawings** toolbar button).
- **Dark & Light Themes**, configurable timezone, fullscreen mode, and one-click **Copy Share Link** (`#/chart?symbol=...&tf=...`).

### Iframe Refresh Isolation & Drawing Protection
- **Zero-Reload Live Updates:** Routine 5-second REST polls and real-time WebSocket ticks never remount or reload the TradingView iframe.
- **Protect Drawings Guard:** Optional shield toggle prompts for confirmation before any action that recreates the free `tv.js` iframe (symbol, timeframe, theme, chart type, studies, or toolbar changes).
- **Widget Monitor Tab:** Live telemetry proving iframe stability — tracks total widget mounts, polls since mount, WebSocket messages since mount, script load latency, last error, and includes a **Test Blocked `tv.js` Fallback** button.

### Real-Data Fallback Chart (When `tv.js` Is Blocked or Offline)
- Automatically detects blocked scripts, ad-blockers, timeouts, or offline browsers and transitions to a **real Binance kline HTML5 Canvas chart** — zero fabricated candles.
- Supports **Candles / Line / Area** modes, **Bollinger Bands (20, 2)** toggle, **SMA 20 & EMA 9** overlays, **scroll-wheel zoom** (40–240 bars), volume histogram, and full **crosshair OHLCV + floating price axis tag**.

### Real-Time Market Data & Analytics (Binance Crypto Pairs)
- **Focused WebSocket Streaming:** Subscribes `@ticker` only to active, watchlist, and alerted crypto pairs (capped at 30 streams) plus `@aggTrade` and `@depth20@1000ms` for the active pair — keeping bandwidth and CPU low while avoiding unnecessary re-renders.
- **Chunked & Tab-Aware REST Polling:** Polls all 96+ catalog Binance pairs in chunked batches (`≤50` symbols/req, default `5s`; configurable to `10s`, `30s`, or `WS only`) with automatic pause in hidden browser tabs, instant refresh on focus, custom invalid-ticker isolation (`HTTP 400`), and `HTTP 429` / `418` cooldown backoff honoring `Retry-After`.
- **Resizable Bottom Analytics Panel** (smooth Pointer Capture drag resize, zero iframe stealing):
  - **Indicators:** Single-row live readout for **SMA (20/50/200)**, **EMA (9/21/50)**, **RSI (14 Wilder) + Stoch RSI %K**, **MACD (12, 26, 9)** with full precision for micro-cap coins, **Bollinger Bands (20, 2) + ATR (14)**, and **Session VWAP + Volume / SMA20**.
  - **Signals:** Rule-based bullish/bearish/neutral summary derived from 7 computed indicators including Stoch RSI %K *(informational only — not financial advice)*.
  - **Market Stats:** **24h Range Position bar** (`Low → High`), Open/High/Low, weighted avg price, best bid/ask, spread (and bps), base/quote volume, and 24h trade count.
  - **Order Book:** Live top-12 bids/asks with cumulative depth bars, spread, and bid/ask volume imbalance.
  - **Recent Trades:** Batched (`140ms`) real-time aggregated trade tape (`@aggTrade`) with compact quantity formatting.
  - **Portfolio:** Honest placeholder stating no authenticated exchange account is connected.

### Search, Watchlist, Alerts & Persistence
- **Fast Symbol Search (`Ctrl+K` or `/`):** Arrow-key (`↑`/`↓` + `Enter`) navigation, category tabs, **Recent symbols** chips, live Binance prices right in search results, and smart custom ticker parsing (`BINANCE:WIFUSDT`, `NASDAQ:INTC`, `EURUSD`, `XAUUSD`, `DXY`).
- **Sortable Watchlist & Favorites:** Sort by Symbol, Last Price, or 24h %; filter inline; show favorites only; hover overlay delete button.
- **Local Price Alerts:** Set `≥` / `≤` price alerts on live Binance crypto pairs with optional notes, in-app clickable toasts, optional Web Audio chime (toggleable in Settings), desktop Web Notifications permission, and one-click re-arm / clear triggered — completely decoupled from the TradingView iframe.
- **Built-In Demo / Paper Trading (Optional):** Practice simulated Market & Limit Long/Short orders (`1x`–`20x` leverage, TP/SL, `0.05%` fee, live Best Bid/Ask fills, `$10k/$25k/$100k` virtual USDT resets) via the right-panel **Trade** tab and bottom **Demo Desk** tab — clearly labeled `DEMO / PAPER`, stored locally in `localStorage`, and strictly isolated from the TradingView iframe.
- **Local S/R Levels & Notes:** Save support/resistance/target/note price levels in `localStorage` with live `%` distance from current price.
- **Backup & Restore:** Export and import all terminal preferences (watchlist, favorites, custom symbols, S/R levels, price alerts, settings) as validated JSON inside **Settings**.

---

## Markets Coverage (148 Instruments)

| Category | Count | Live External Quote Feed | Included Instruments |
| --- | :---: | :---: | --- |
| **Crypto** | **96** | Binance REST + WS (`LIVE`) | L1/Majors (`BTC`, `ETH`, `SOL`, `BNB`, `XRP`, `ADA`, `AVAX`, `SUI`, `TRX`, `TON`, `DOT`, `LTC`, `BCH`, `XLM`, `ATOM`, `NEAR`, `APT`, `HBAR`, `ALGO`, `ICP`, `VET`, `FTM`, `SEI`, `TIA`, `EGLD`, `ETC`, `FLOW`, `MINA`, `KAVA`, `ZIL`, `IOTA`, `QTUM`), L2/Interop (`ARB`, `OP`, `STRK`, `ZK`, `POL`, `STX`, `IMX`, `ZRO`, `QNT`), DeFi/RWA (`LINK`, `INJ`, `UNI`, `AAVE`, `MKR`, `ENA`, `EIGEN`, `ONDO`, `OM`, `PENDLE`, `LDO`, `CRV`, `SNX`, `COMP`, `SUSHI`, `1INCH`, `CAKE`, `RUNE`, `DYDX`, `GMX`, `JUP`, `JTO`, `RAY`, `PYTH`), AI/Infra (`TAO`, `RENDER`, `FET`, `WLD`, `VIRTUAL`, `ARKM`, `GRT`, `FIL`, `AR`, `ENS`, `THETA`), Gaming (`GALA`, `SAND`, `MANA`, `AXS`, `BEAMX`, `NOT`, `CHZ`), Memes (`DOGE`, `SHIB`, `PEPE`, `WIF`, `BONK`, `FLOKI`, `PENGU`, `TRUMP`, `MEME`, `NEIRO`, `BOME`), Gold (`PAXG`, `XAUT`) — *all `/USDT`* |
| **Stocks** | **18** | Inside TradingView iframe | `AAPL`, `NVDA`, `MSFT`, `TSLA`, `AMZN`, `META`, `GOOGL`, `NFLX`, `AMD`, `AVGO`, `PLTR`, `COIN`, `MSTR`, `JPM`, `V`, `MA`, `BRK.B`, `XOM` |
| **Forex** | **14** | Inside TradingView iframe | `EUR/USD`, `GBP/USD`, `USD/JPY`, `USD/CHF`, `AUD/USD`, `USD/CAD`, `NZD/USD`, `EUR/GBP`, `EUR/JPY`, `GBP/JPY`, `AUD/JPY`, `EUR/CHF`, `EUR/AUD`, `GBP/CHF` |
| **Indices** | **10** | Inside TradingView iframe | `SPY`, `QQQ`, `DIA`, `IWM`, `SPX`, `NDX`, `DJI`, `DXY`, `VIX`, `NI225` |
| **Macro** | **10** | Inside TradingView iframe | `XAU/USD` (Gold), `XAG/USD` (Silver), `WTI OIL`, `BRENT`, `NATGAS`, `COPPER`, `XPT/USD` (Platinum), `US10Y`, `US02Y`, `US30Y` |

> Need something not listed? Press `Ctrl+K` or `/` and enter any valid TradingView symbol (e.g. `COINBASE:BTCUSD`, `NYSE:DIS`, `OANDA:XAUUSD`, `BINANCE:WIFUSDT`).

**Markets Overview** (`#/markets`) adds a flat hairline **Pulse Strip** (breadth bar, top gainer, top loser, highest 24h volume, catalog volume), category counts, **crypto sector filters** (`L1`, `L2`, `DeFi`, `AI`, `Gaming`, `Meme`, `Gold`), sortable columns, and one-click Watchlist toggle buttons.

---

## Keyboard Shortcuts

Press **`?`** anywhere in the terminal to open the interactive cheat-sheet. Shortcuts automatically pause while typing in inputs or when a modal is open.

| Shortcut | Action |
| --- | --- |
| `Ctrl+K` / `Cmd+K` / `/` | Open Symbol Search |
| `↑` / `↓` / `Enter` | Navigate & open highlighted search result |
| `1` – `9`, `0` | Switch timeframe (`1m`, `5m`, `15m`, `30m`, `1H`, `2H`, `4H`, `1D`, `1W`, `1M`) |
| `Alt+W` | Toggle right Watchlist panel |
| `Alt+B` | Toggle bottom analytics panel |
| `Alt+T` | Toggle Dark / Light theme |
| `Alt+P` | Toggle Protect Drawings confirmation |
| `Alt+M` | Switch between Chart and Markets Overview |
| `Alt+F` | Toggle fullscreen terminal |
| `?` | Show Keyboard Shortcuts dialog |
| `Esc` | Close open modal, dropdown menu, or mobile drawer |

---

## Architecture

```mermaid
flowchart LR
    subgraph Feeds["Public Browser Feeds (No Keys)"]
        BR["Binance REST\n(/ticker/24hr, /klines)"]
        BW["Binance WebSocket\n(@ticker, @aggTrade, @depth20)"]
        TV["TradingView tv.js\n(Lazy Singleton Loader)"]
    end

    subgraph Stores["Isolated External Stores"]
        MS["marketStore"]
        TS["telemetryStore"]
        PS["preferencesStore\n(localStorage)"]
    end

    subgraph UI["React 19 Terminal UI"]
        STRIP["Symbol Strip / Watchlist /\nMarkets Overview"]
        BOT["Bottom Panel\n(Indicators, Signals, Stats,\nOrder Book, Tape, Monitor)"]
        CHART["TradingViewChart\n(React.memo · Isolated iframe)"]
        FB["FallbackKlineChart\n(Real-data HTML5 Canvas)"]
    end

    BR --> MS
    BW --> MS
    BR --> TS
    BW --> TS
    TV --> CHART
    MS --> STRIP
    MS --> BOT
    MS --> FB
    TS --> BOT
    PS -.->|"Only explicit user actions\n(symbol / TF / theme / style / studies)"| CHART
```

### Project Structure

```text
├── index.html                        # App shell & Open Graph meta (tv.js omitted for lazy load)
├── vite.config.ts                    # Vite 8 build config (lazy ChartWorkspace code-split)
├── tsconfig.json                     # Strict TypeScript compiler configuration
├── .env.example                      # Optional public endpoint override template
├── start.bat / stop.bat              # Optional Windows dev-server launchers
├── tests/
│   ├── resolve-ts.mjs                # Zero-dependency Node ESM extension resolver
│   └── core.test.ts                  # Unit tests (indicators, format, symbols, storage)
└── src/
    ├── main.tsx                      # React root entry point
    ├── App.tsx                       # Layout shell, hash routing (?symbol=&tf=), shortcuts, guards
    ├── vite-env.d.ts                 # Vite environment variable types
    ├── config/
    │   ├── env.ts                    # Validated public endpoint configuration (VITE_*)
    │   ├── chartConfig.ts            # Timeframes, styles, studies, timezones, drawing guide
    │   └── symbols.ts                # 148-instrument global catalog & smart symbol parser
    ├── services/
    │   ├── tvScriptLoader.ts         # Lazy tv.js singleton loader with timeout/block detection
    │   ├── marketDataService.ts      # Focused WS + chunked REST polling manager
    │   ├── priceAlertService.ts      # Decoupled local alert evaluator, chime & notifications
    │   └── demoTradeService.ts       # Decoupled paper-trading Limit/TP/SL/liq evaluator
    ├── store/
    │   ├── marketStore.ts            # Quotes (throttled rev), klines, depth, batched tape
    │   ├── preferencesStore.ts       # Validated localStorage preferences, levels & alerts
    │   ├── demoTradeStore.ts         # Validated localStorage virtual demo trading state
    │   └── telemetryStore.ts         # Script state, mount counters, poll/WS diagnostics
    ├── components/
    │   ├── chart/
    │   │   ├── ChartWorkspace.tsx    # Symbol strip, toolbar, presets, share link, fallback host
    │   │   ├── TradingViewChart.tsx  # Memoized, isolated tv.js iframe host
    │   │   └── FallbackKlineChart.tsx# Interactive Canvas chart (Candles/Line/Area, BB, zoom)
    │   ├── AlertToasts.tsx           # Clickable toast stack for price alerts & demo fills
    │   ├── DemoTradeTicket.tsx       # Paper trading Market/Limit ticket with TP/SL & leverage
    │   ├── DemoDeskView.tsx          # Bottom Demo Desk (Positions, Open Orders, Trade History)
    │   ├── Header.tsx                # Compact top nav, connection badge, fullscreen & layout controls
    │   ├── StatusBar.tsx             # Isolated bottom status bar (feed, latency, iframe, UTC clock)
    │   ├── WatchlistPanel.tsx        # Horizontally resizable watchlist, vol toggle, levels, alerts
    │   ├── BottomPanel.tsx           # Vertically resizable analytics (Overview, Indicators, etc.)
    │   ├── PanelViews.tsx            # Order Book, Signals, and Portfolio views
    │   ├── MarketsOverview.tsx       # Lazy #/markets table with pulse strip & sorting
    │   ├── SymbolSearchModal.tsx     # Ctrl+K search, recent chips, live quotes, custom input
    │   ├── SettingsModal.tsx         # Settings + JSON backup/restore
    │   ├── ShortcutsModal.tsx        # Interactive keyboard shortcuts modal
    │   ├── ConfirmReloadModal.tsx    # Protect Drawings confirmation dialog
    │   └── ErrorBoundary.tsx         # Runtime error recovery boundaries
    ├── styles/
    │   ├── tokens.css                # Dark/light CSS design tokens
    │   ├── global.css                # Base reset, layout shell, shared UI primitives
    │   └── components.css            # Terminal panels, tables, modals, responsive rules
    ├── types/
    │   └── market.ts                 # Shared TypeScript interfaces
    └── utils/
        ├── format.ts                 # Price, signed delta, percent, compact volume formatters
        ├── indicators.ts             # SMA, EMA, Wilder RSI, Stoch RSI, MACD, BB, VWAP, ATR
        └── storage.ts                # Allow-list validated localStorage persistence
```

---

## Getting Started

### Prerequisites

- **Node.js** `20.19+` or `22+` LTS recommended
- Browser internet access to `s3.tradingview.com`, `api.binance.com`, and `stream.binance.com`

### Run Locally

```bash
git clone <your-repo-url>
cd <your-repo-directory>
npm install
npm run dev
```

Open `http://localhost:5173`. On Windows, you can also double-click `start.bat` (starts dev server and opens browser) and `stop.bat` (stops port `5173`).

### Build Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server on port `5173` |
| `npm run typecheck` | Run strict TypeScript check (`tsc --noEmit`) |
| `npm test` | Run zero-dependency unit tests (`node --test`, Node `22.15+` / `26+`) |
| `npm run build` | Type-check and compile production bundle to `dist/` |
| `npm run preview` | Preview the built `dist/` bundle locally |

### Optional Environment Variables

No API keys or secrets are needed. Copy `.env.example` to `.env.local` only if you want to override the default public endpoints:

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_TRADINGVIEW_SCRIPT_URL` | `https://s3.tradingview.com/tv.js` | Official TradingView widget script (`https://` required) |
| `VITE_BINANCE_REST_BASE` | `https://api.binance.com/api/v3` | Public Binance REST base URL (`https://` required) |
| `VITE_BINANCE_WS_BASE` | `wss://stream.binance.com:9443/stream?streams=` | Public Binance combined WebSocket URL (`wss://` required) |

> **Security note:** Never place API keys, tokens, or secrets in `VITE_*` variables — Vite embeds them into the public browser bundle.

---

## Deployment

TickPane builds to pure static files in `dist/`, making deployment free and effortless:

### Cloudflare Workers (Static Assets)
The live site at **[charts.mymn.me](https://charts.mymn.me)** deploys automatically via Cloudflare Workers Static Assets using `wrangler.jsonc`:
- **Build command:** `npm run build`
- **Deploy command:** `npx wrangler deploy`
- **Assets directory:** `./dist`

### Self-Hosting (Caddy / Nginx)
Build `dist/` and serve it from any static web server:
```caddy
charts.example.com {
    root * /var/www/tickpane/dist
    encode gzip
    file_server
}
```

If applying a strict reverse-proxy `Content-Security-Policy`, allow:
- `script-src`: `'self' https://s3.tradingview.com`
- `frame-src`: `https://www.tradingview.com https://s.tradingview.com https://www.tradingview-widget.com`
- `style-src`: `'self' 'unsafe-inline' https://fonts.googleapis.com`
- `font-src`: `'self' https://fonts.gstatic.com data:`
- `img-src`: `'self' data: https://*.tradingview.com`
- `connect-src`: `'self' https://api.binance.com wss://stream.binance.com:9443`

---

## Screenshots

Screenshots are not yet checked into the repo. Visit the live deployment at **[https://charts.mymn.me](https://charts.mymn.me)**, or place captures under `docs/screenshots/` to embed them here:

- `docs/screenshots/chart-dark.png` — Main terminal (dark theme)
- `docs/screenshots/chart-light.png` — Light theme
- `docs/screenshots/markets-overview.png` — 148-instrument Markets Overview
- `docs/screenshots/fallback-canvas.png` — Real Binance kline fallback chart

---

## Known Limitations

- **Free `tv.js` widget constraints:**
  - TradingView's free widget exposes no JS API to change symbol, timeframe, theme, chart type, or studies in-place; those explicit actions recreate the iframe. Routine 5-second market updates **never** recreate it.
  - Drawings created inside the TradingView iframe cannot be read or persisted to `localStorage` by host-page JS. Saving drawings across reloads requires TradingView's licensed Charting Library.
  - Changing symbols via the widget's internal search bar does not notify the outer header or Binance feeds; use `Ctrl+K`, `/`, or the Watchlist to keep both synchronized.
- **Non-crypto quote feeds:** External REST/WS quotes, order book depth, trade tape, client-side indicators, local price alerts, and the fallback canvas chart cover the 96 Binance crypto pairs (plus any custom `BINANCE:*` pair you add). Stocks, forex, indices, and macro instruments stream real data directly inside the TradingView iframe.
- **Browser-local alerts:** Price alerts run inside the open browser tab and are stored in `localStorage` (not server-side push). Keep the tab open to receive chimes or notifications.
- **Browser E2E tests:** Core unit tests run via `npm test`, while full chart/iframe workflows are verified via strict `tsc --noEmit`, `vite build`, and live browser QA.

---

## Roadmap

- Add Playwright E2E regression tests covering iframe stability across 5s polls and resize drags.
- Add ESLint + Prettier configuration and CI workflow.
- Add optional multi-chart split layout (2×1 / 2×2 grid).
- Add additional public crypto exchange adapters (Coinbase / Kraken) for multi-venue fallback.

---

## Contributing & Security

- Contribution workflow & architecture rules: [CONTRIBUTING.md](CONTRIBUTING.md)
- Vulnerability reporting & `VITE_*` security guidance: [SECURITY.md](SECURITY.md)
- Release history: [CHANGELOG.md](CHANGELOG.md)

---

## Author

Made by **Manan** — [@ezmanan](https://github.com/ezmanan) · Repository: [github.com/ezmanan/tickpane](https://github.com/ezmanan/tickpane) · Live: [charts.mymn.me](https://charts.mymn.me)

---

## License & Third-Party Notices

- **Project license:** Released under the [MIT License](LICENSE) (`Copyright (c) 2026 Manan (ezmanan)`).
- **TradingView:** Loaded externally from `https://s3.tradingview.com/tv.js` at runtime. This repository does **not** copy, redistribute, or claim ownership of any TradingView code or trademarks. Usage is subject to TradingView's terms.
- **Binance:** Public market data is fetched directly by the user's browser from Binance's public APIs; no affiliation is implied.
- **Open-source dependencies:** All npm packages use permissive licenses (`MIT`, `ISC`, `Apache-2.0`, `BSD-3-Clause`, and dev-only `MPL-2.0` via `lightningcss`).
