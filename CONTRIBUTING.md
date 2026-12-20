# Contributing to ApexTerm

Thank you for your interest in contributing to ApexTerm!

## Development Setup

1. Ensure you have Node.js (LTS) installed.
2. Install dependencies:
   ```bash
   npm install
   ```
3. (Optional) Copy `.env.example` to `.env.local` if you need to override public endpoint URLs.
4. Run the development server:
   ```bash
   npm run dev
   ```

## Before Opening a Pull Request

Please verify:

1. TypeScript compiles cleanly with zero errors:
   ```bash
   npm run typecheck
   ```
2. The production bundle builds cleanly:
   ```bash
   npm run build
   ```
3. No secrets, API keys, `.env.local` files, build artifacts (`dist/`), or local tooling configs (`.claude/`, `.vscode/`) are staged.
4. Routine market data updates remain isolated from `src/components/chart/TradingViewChart.tsx` so the TradingView iframe never reloads on ticker polls or WebSocket messages.
5. Do not copy or commit proprietary TradingView library code into this repository.

## Code Style & Architecture Guidelines

- Keep `strict` TypeScript enabled; avoid `any`.
- Never fabricate market data, indicator outputs, or portfolio balances—display explicit unavailable/stale states when feeds fail.
- Put public endpoint overrides in `src/config/env.ts` (`VITE_*` variables only; never store secrets).
- Keep PRs focused and describe manual verification steps clearly in the PR description.
- Note that this project does not yet have an automated unit test suite or ESLint config; contributions adding them are welcome.

## Reporting Bugs

Please open a GitHub issue with:
- Clear reproduction steps
- Expected vs. actual behavior
- Browser, OS, and viewport size
- Relevant browser console errors or Widget Monitor readings (redact any personal or network details)
