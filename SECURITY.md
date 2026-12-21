# Security Policy

## Scope

**TickPane** ([https://charts.mymn.me](https://charts.mymn.me)) is a **client-only** static frontend charting terminal. It does not authenticate users, store exchange API keys, connect to a database, or execute trades.

## Reporting a Vulnerability

If you find a security issue in this repository:

1. **Do not** publish details in a public issue.
2. Report it privately via GitHub Security Advisories (**Security → Report a vulnerability**) or direct maintainer contact.
3. Include a concise description, reproduction steps, and potential impact.

## Security Guidelines for Self-Hosters & Contributors

- **Never put secrets in `VITE_*` variables.** Vite bundles all `VITE_*` values directly into public browser JavaScript.
- **Never commit `.env`, `.env.local`, private keys, or credential files.** Only `.env.example` with non-secret public defaults should be tracked.
- **Endpoint protocol validation:** `src/config/env.ts` enforces `https://` for script/REST endpoints and `wss://` for WebSocket endpoints.
- **Third-party runtime dependencies:**
  - The TradingView widget script loads directly from `https://s3.tradingview.com/tv.js` into a cross-origin iframe.
  - Public crypto market data loads directly from `api.binance.com` and `stream.binance.com`.
- **Recommended CSP headers** (when self-hosting behind a reverse proxy):
  ```text
  default-src 'self';
  script-src 'self' https://s3.tradingview.com;
  frame-src https://www.tradingview.com https://s.tradingview.com https://www.tradingview-widget.com;
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  font-src 'self' https://fonts.gstatic.com data:;
  img-src 'self' data: https://*.tradingview.com;
  connect-src 'self' https://api.binance.com wss://stream.binance.com:9443;
  ```
- **Adding trading execution:** If you fork TickPane to place orders or read private balances, keep all exchange API keys and signing logic inside a separate, hardened backend service with proper authentication, rate limiting, and audit logs.
