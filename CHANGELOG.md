# Changelog

All notable changes to **TickPane** (formerly ApexTerm, [https://charts.mymn.me](https://charts.mymn.me)) are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.2.0] - 2026-12-21

### Added
- **Built-In Demo / Paper Trading Desk (Optional, Toggleable):**
  - Added a dedicated **Trade** ticket inside the right side panel (`DEMO / PAPER` badge + ON/OFF switch, also toggleable in Settings) and a live `DEMO $100,000` equity pill in the header.
  - Supports **Market** (live Best Ask / Best Bid fill) and **Limit** orders, **Long / Short** positions, selectable leverage (`1x`–`20x`), `0.05%` paper fee calculation, optional **Take Profit / Stop Loss**, isolated liquidation checks, partial (`50%`) or full closes, and one-click virtual balance resets (`$10k` / `$25k` / `$100k`).
  - Added a **Demo Desk** bottom tab displaying Open Positions with live Unrealized PnL & ROE%, Pending Limit Orders with cancel/refund, Closed Trade History with Realized PnL & win rate, and `Close All` / `Reset`.
  - Background `demoTradeService` auto-fills Limit orders and triggers TP/SL/Liquidation against live Binance quotes, pins open-position symbols to focused WebSocket streams, fires clickable execution toasts, and stays **100% isolated from the TradingView iframe**.
- Added automated unit tests covering demo order validation, leverage margin/fee math, partial closes, limit cancel refunds, and `localStorage` sanitization.

## [2.1.0] - 2026-12-21

### Changed
- **Rebranded to TickPane:** Renamed application branding, metadata, package (`tickpane`), Cloudflare Worker (`wrangler.jsonc`), repository links (`github.com/ezmanan/tickpane`), notifications, and backup export filenames from ApexTerm to **TickPane**.
- **Seamless `localStorage` migration:** Automatically migrates existing `apexterm_preferences_v1` user preferences (watchlist, favorites, custom symbols, S/R levels, price alerts, and panel sizes) into `tickpane_preferences_v1` on first load.

## [2.0.0] - 2026-12-21

### Changed — Institutional Trading Terminal UI Transformation
- **Design System & Typography:** Rebuilt token system (`tokens.css` / `global.css`) around `#080B10` / `#0D1118` / `#101620` / `#151D28` institutional surfaces, subtle blue-grey hairlines (`#1A2332`), electric blue (`#2962FF`) accent, refined market green/red (`#16C784` / `#EA3943`), and **JetBrains Mono** tabular numerals paired with **Inter**.
- **Header & Market Strip:** Compact `38px` workstation header with fullscreen control, crisp segmented `Terminal` / `Markets` switcher, and `Ctrl+K` palette trigger; upgraded market strip with live **Best Bid**, **Best Ask**, and **Spread (bps)** plus subtle skeleton loading and tick flash.
- **Chart Workspace & Indicator Management:** Added searchable **Chart Studies** popover with active study chips and one-click clear/presets, direct **TV Tools** (native toolbar: Compare, fx Indicators, Undo/Redo, Snapshot) toggle, and chart settings trigger. Matched TradingView `toolbar_bg` (`#0D1118` / `#F4F6FA`).
- **Upgraded Fallback Canvas Chart:** Added click-and-drag historical panning, **SMA / EMA / BB** independent toggles, `Live` jump-back button, and crisp `#080B10` axis hairlines.
- **Resizable Watchlist Monitor:** Added Pointer Capture horizontal drag resize (`256px`–`440px`, persisted in `localStorage`, iframe pointer-events disabled during drag) and optional **24h Volume** readout toggle.
- **Bottom Analytics Workspace:** Added **Overview** synthesis tab (`24h Session Range`, `Top of Book & Flow` with Bid/Ask imbalance split bar, and `Technicals` summary) as default tab, hairline-column `Indicators` layout (`6` / `3×2` / `2×3` / `1`), and Order Book Bid/Ask imbalance bar.
- **Markets Scanner (`#/markets`):** Upgraded with flat hairline 5-cell Pulse Strip (including breadth progress bar & total catalog 24h volume), **crypto sector tags & sub-filters** (`L1`, `L2`, `DeFi`, `AI`, `Gaming`, `Meme`, `Gold`), change pills, and search clear button.
- **Command Palette & Settings:** Added match highlighting (`<mark>`, XSS-safe) and keyboard hint footer in `Ctrl+K`, grouped Settings sections (`Chart Engine`, `Feeds & Safety`, `Data & Backup`), and accessible pill toggle switches (`.apex-switch`).
- **Institutional Status Bar (`StatusBar.tsx`):** Isolated bottom telemetry bar displaying live feed status, REST latency, `IFRAME 1x` mount proof, active alert count, live **UTC clock**, and attribution links.

## [1.3.0] - 2026-12-21

### Added
- **Local Price Alerts:** Added an `Alerts` tab inside the right side panel to configure `≥` / `≤` alerts on live Binance crypto pairs with optional notes, live `%` distance tracking, clickable toast notifications (`AlertToasts`), optional Web Audio chime (`Settings`), browser desktop Notification permission, and re-arm / clear-triggered controls — fully decoupled from the TradingView iframe.
- **Automated Unit Test Suite (`npm test`):** Added zero-dependency Node native tests (`tests/core.test.ts` + `tests/resolve-ts.mjs`) covering indicator math (SMA, EMA, Wilder RSI, MACD, Bollinger, VWAP, ATR, Stoch RSI %K), price/volume/quantity formatting, symbol catalog uniqueness & parser validation, and strict `localStorage` sanitization/capping.
- **Signals Tab upgrade:** Added **Stoch RSI %K (14)** as a 7th directional reading alongside SMA, EMA, RSI, MACD, Bollinger %B, and VWAP.

### Changed
- **Focused WebSocket + Chunked REST Architecture:** Limited WebSocket `@ticker` subscriptions to active, watchlist, and alerted crypto pairs (≤30 streams) plus active `@aggTrade` & `@depth20@1000ms`, while keeping all 96+ catalog Binance pairs fresh via chunked 5-second REST batches (`≤50`/request).
- **Tab-Aware Polling & Render Throttling:** Paused 5s REST polling when the browser tab is hidden (instant refresh on return), throttled aggregate quote subscribers (`1.2s`) via `quotesRevision`, and batched `@aggTrade` updates (`140ms`) to eliminate main-thread thrashing during volatility.

### Fixed
- Fixed **Markets Overview** live Pulse Strip and column sorting freezing after initial load by subscribing to throttled `quotesRevision` instead of `quotes.size`.
- Fixed micro-cap meme coin (`PEPE`, `SHIB`, `BONK`, `FLOKI`, `NEIRO`) precision truncation in `formatPrice` (≥8 decimals below `0.0001`), `MACD` readouts (preventing `0.0000`), and compact `B`/`M`/`K` formatting in `formatQty`.
- Fixed invalid custom Binance tickers breaking batched `/ticker/24hr` requests by automatically isolating HTTP `400` custom symbols.
- Cleared stale order book depth immediately on symbol switch and reset `activeCandleKey` on service stop.

## [1.2.1] - 2026-12-20

### Added
- Expanded crypto catalog from 28 to **96 verified live Binance Spot USDT pairs** (148 total instruments across Crypto, Stocks, Forex, Indices, and Macro), covering L1s, L2s/interop, DeFi/RWA, AI/infra, gaming/metaverse, meme coins, and tokenized gold (`PAXG`, `XAUT`). Every pair verified active with HTTP `200` on Binance `/api/v3/ticker/24hr`.

## [1.2.0] - 2026-12-20

### Added
- **80-instrument global market catalog:** Expanded to 28 live Binance crypto spot pairs, 18 major US stocks, 14 forex major/cross pairs, 10 global indices/ETFs, and 10 macro/commodity/yield instruments. All 28 Binance pairs validated against live `/api/v3/ticker/24hr`.
- **Markets Overview upgrades:** Added live **Crypto Pulse Strip** (breadth up/down, top gainer, top loser, highest 24h volume), category item counts, sortable columns (Instrument, Last Price, 24h %, 24h Vol), and one-click Watchlist toggle buttons.
- **Enhanced Symbol Search (`Ctrl+K` / `/`):** Added Recent Symbols strip, live Binance prices & 24h % right inside search rows, search clear button, and smart bare-ticker parsing for forex (`EURUSD`), commodities (`XAUUSD`, `SILVER`, `WTI`), indices (`DXY`, `VIX`, `SPX`, `NDX`, `DJI`), and micro-cap meme tokens (8-decimal precision).
- **Chart Toolbar upgrades:** Added one-click **Indicator Study Presets** (*Trend*, *Momentum*, *Volatility*, *Clear*) and **Copy Share Link** button (`#/chart?symbol=...&tf=...`).
- **Shareable deep links:** App parses and applies `symbol` and `tf` query parameters from the URL hash on load and `hashchange`.
- **Upgraded Fallback Canvas Chart:** Added Candles / Line / Area mode switch, Bollinger Bands (20, 2) overlay toggle, scroll-wheel zoom (40–240 bars), and horizontal crosshair with floating price axis tag.
- **Extra live indicators & Market Stats:** Added Wilder **ATR (14)**, **Stoch RSI %K**, and a visual **24h Range Position bar** (`Low → High`).
- **Settings Backup & Restore:** Added JSON export/import with schema sanitization for watchlist, favorites, custom symbols, local S/R levels, and settings.
- **Live deployment metadata:** Added `https://charts.mymn.me` Open Graph tags and Cloudflare Workers Static Assets deployment docs (`wrangler.jsonc`).

### Fixed
- Removed `reloadReason` from `TradingViewChart`'s `useEffect` dependency array (stored in `useRef`) to guarantee the iframe only remounts on structural chart changes or explicit reload.
- Matched TradingView `toolbar_bg` to `--bg-panel` (`#0e1014` dark / `#f5f7fa` light).
- Added strict allow-list validation in `sanitizePreferences()` (`localStorage` + JSON imports) for theme, interval, chart style, studies, and timezone.
- Added `Escape` key closing to `SettingsModal` and `ConfirmReloadModal`.
- Updated `FallbackKlineChart` colors to match `tokens.css`.

## [1.1.0] - 2026-12-20

### Added
- Interactive **Keyboard Shortcuts modal** (`?`) and full guarded shortcuts (`Ctrl+K`/`/`, `1`–`0` timeframes, `Alt+W`, `Alt+B`, `Alt+T`, `Alt+P`, `Alt+M`, `Alt+F`, `Esc`).
- Arrow-key (`↑`/`↓` + `Enter`) navigation inside Symbol Search.
- Mobile drawer backdrop scrim with pointer click-through prevention.
- Grip notch indicator on the bottom-panel resizer handle.
- Progressive responsive column hiding in Markets Overview.

### Fixed
- Fixed right-edge clipping of `24h %` pills and `TV Chart` labels inside the Watchlist panel.
- Fixed bottom-panel resize glitch caused by TradingView iframe stealing pointer events and per-pixel React re-renders (switched to Pointer Capture + `requestAnimationFrame` + dynamic height clamping).
- Added `hashchange` listener so `#/chart` ↔ `#/markets` URL changes update the view immediately without reloading.
- Polished single-line headers across all 6 Indicators cards on `1440px` desktop.
- Fixed mobile (`390×844`) symbol strip overflow and squished timeframe buttons.

## [1.0.0] - 2026-12-19

### Added
- Initial release of ApexTerm: React 19 + TypeScript + Vite 8 charting terminal.
- Lazy-loaded official TradingView Advanced Chart widget (`tv.js`) isolated from 5-second market polling and WebSocket updates.
- Real-time Binance public REST & WebSocket feeds with rate-limit backoff and offline/reconnect handling.
- Resizable bottom analytics panel (Indicators, Signals, Market Stats, Order Book, Recent Trades, Portfolio, Widget Monitor).
- Watchlist, favorites, `localStorage`-persisted local S/R level notes, and Protect Drawings confirmation modal.
- Public release hygiene: `.gitignore`, `.env.example`, `src/config/env.ts`, `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, and `CHANGELOG.md`.
