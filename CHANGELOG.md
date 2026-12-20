# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-19

### Added
- Institutional dark/light charting terminal UI built with React 19, TypeScript, and Vite 8.
- Lazy-loaded official TradingView Advanced Chart widget (`tv.js`) isolated from 5-second market polling and WebSocket updates.
- Real-time Binance public REST (`24hr` tickers, `klines`) and WebSocket (`@ticker`, `@aggTrade`, `@depth20@1000ms`) market data feeds with rate-limit backoff and offline/reconnect handling.
- Real-data HTML5 Canvas candlestick fallback chart (volume, SMA 20, EMA 9, crosshair OHLCV) when `tv.js` is blocked, timed out, or offline.
- Markets Overview (`#/markets`) lazy route that does not load `tv.js` until the user opens the Chart view.
- Resizable bottom analytics panel with Indicators (SMA, EMA, Wilder RSI, MACD, Bollinger Bands, Session VWAP, Volume), rule-based Signals, Market Stats, Order Book, Recent Trades, Portfolio placeholder, and Widget Monitor diagnostics.
- Filterable Watchlist, favorites, `Ctrl+K` symbol search with custom ticker parsing, and `localStorage`-persisted local S/R level notes.
- Protect Drawings confirmation modal to warn before iframe-recreating actions.
- Optional Windows launcher scripts (`start.bat`, `stop.bat`).
- Public release preparation: `.gitignore`, `.env.example`, `src/config/env.ts`, `src/vite-env.d.ts`, `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, and `CHANGELOG.md`.

### Changed
- Centralized public TradingView and Binance endpoint URLs in `src/config/env.ts` with `VITE_*` environment override support and scheme validation.
- Removed a duplicate `restartPollTimer()` invocation during `MarketDataService.start()`.
