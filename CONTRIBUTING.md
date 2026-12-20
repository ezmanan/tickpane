# Contributing to ApexTerm

Thank you for helping improve **ApexTerm** ([https://charts.mymn.me](https://charts.mymn.me))!

## Local Development Setup

1. Install **Node.js** `20.19+` or `22+` LTS.
2. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
3. *(Optional)* Copy `.env.example` to `.env.local` if you need to override default public endpoints.
4. Start the local dev server:
   ```bash
   npm run dev
   ```

## Pre-PR Checklist

Before opening a pull request, please verify:

- [ ] `npm run typecheck` passes with **0 errors**.
- [ ] `npm run build` succeeds cleanly with lazy code-splitting intact.
- [ ] No secrets, API keys, `.env.local` files, `dist/`, `node_modules/`, or local tooling directories are staged.
- [ ] `src/components/chart/TradingViewChart.tsx` remains strictly isolated from `marketStore` and `telemetryStore` (5-second polls and WebSocket ticks must **never** remount the iframe).
- [ ] No proprietary TradingView library code is copied into the repository.
- [ ] Desktop (`1440×900`) and mobile (`390×844`) layouts were checked for any clipping or overlap.

## Architecture & Code Guidelines

- **Strict TypeScript:** Keep `strict: true`, `noUnusedLocals`, and `noUnusedParameters` passing; avoid `any`.
- **Honest market data:** Never fabricate prices, candles, indicator values, or balances — display explicit stale/unavailable states when feeds fail.
- **Public configuration only:** Add build-time endpoint overrides through `src/config/env.ts` (`VITE_*` variables with protocol validation). Never store credentials in frontend code.
- **New symbols:** Verify any new Binance spot pair returns HTTP `200` on `GET /api/v3/ticker/24hr?symbols=[...]` before adding it to `DEFAULT_SYMBOLS` (one invalid symbol causes Binance to reject the whole batch with HTTP `400`).
- **Focused PRs:** Keep changes scoped and document manual verification steps in the PR description.

## Reporting Bugs & Feature Requests

When opening an issue, please include:
1. Steps to reproduce
2. Expected vs. actual behavior
3. Browser, OS, and viewport size
4. Relevant console errors or **Widget Monitor** diagnostics (redact any personal/network info)
