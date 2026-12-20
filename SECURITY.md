# Security Policy

## Scope

ApexTerm is a **client-only** frontend charting terminal. It does not handle user authentication, store exchange API keys, connect to a database, or execute trades.

## Reporting a Vulnerability

If you discover a security vulnerability in this repository:

1. **Do not** disclose it publicly in a GitHub issue.
2. Report it privately to the repository maintainer via GitHub Security Advisories (**Security → Report a vulnerability**) or private contact channel once published.
3. Include a concise description, reproduction steps, and potential impact.

## Security Guidelines for Contributors & Self-Hosters

- **Never put secrets in `VITE_*` variables.** Vite embeds all `VITE_*` variables directly into public client-side JavaScript bundles.
- **Do not commit `.env`, `.env.local`, private keys, or credential files.** Only `.env.example` with non-secret placeholder defaults should be tracked.
- **Validate external endpoint overrides.** Only `https://` URLs for REST/script endpoints and `wss://` URLs for WebSocket streams are accepted by `src/config/env.ts`.
- **Adding trading/exchange execution:** If you fork ApexTerm to integrate authenticated exchange accounts or order execution, place all API keys, signing logic, and rate limiting behind a dedicated, hardened backend service with proper CORS, auth, and audit logging.
- **Third-party scripts:** The official TradingView widget script is loaded directly from `https://s3.tradingview.com/tv.js` at runtime and executes inside a cross-origin iframe. Review TradingView's security and terms before production deployment.
