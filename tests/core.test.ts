import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_SYMBOLS, parseCustomSymbol } from '../src/config/symbols.ts';
import {
  formatCompactVolume,
  formatPercent,
  formatPrice,
  formatQty,
  formatSignedPrice,
} from '../src/utils/format.ts';
import {
  computeATR,
  computeBollinger,
  computeEMA,
  computeIndicatorSnapshot,
  computeMACD,
  computeRSI,
  computeSMA,
  computeStochRSIK,
  computeVWAP,
} from '../src/utils/indicators.ts';
import {
  computeLiquidationPrice,
  computeUnrealizedPnl,
  demoTradeStore,
  sanitizeDemoAccount,
} from '../src/store/demoTradeStore.ts';
import {
  LEGACY_STORAGE_KEY,
  loadPreferences,
  sanitizePreferences,
  STORAGE_KEY,
} from '../src/utils/storage.ts';
import type { Candle } from '../src/types/market.ts';

function makeCandles(count: number, startPrice = 100, step = 1): Candle[] {
  const baseTime = Date.UTC(2026, 0, 1, 0, 0, 0);
  return Array.from({ length: count }, (_, i) => {
    const close = startPrice + i * step;
    const open = close - step * 0.5;
    return {
      time: baseTime + i * 15 * 60 * 1000,
      open,
      high: Math.max(open, close) + 1.25,
      low: Math.min(open, close) - 0.75,
      close,
      volume: 100 + i * 2,
    };
  });
}

describe('format utilities', () => {
  it('formats standard and sub-cent meme prices cleanly', () => {
    assert.equal(formatPrice(94250.456, 2), '94,250.46');
    assert.equal(formatPrice(0.00000409, 8), '0.00000409');
    assert.equal(formatPrice(0.00000409, 2), '0.00000409');
    assert.equal(formatPrice(0.004521, 4), '0.004521');
    assert.equal(formatPrice(null), '—');
    assert.equal(formatPrice(Number.NaN), '—');
    assert.equal(formatSignedPrice(1.5, 2), '+1.50');
    assert.equal(formatSignedPrice(-1.5, 2), '-1.50');
    assert.equal(formatPercent(2.345), '+2.35%');
    assert.equal(formatPercent(-0.5), '-0.50%');
  });

  it('compacts volumes and meme quantities', () => {
    assert.equal(formatCompactVolume(2_500_000_000), '2.50B');
    assert.equal(formatCompactVolume(3_250_000), '3.25M');
    assert.equal(formatCompactVolume(12_400), '12.40K');
    assert.equal(formatQty(5_500_000_000), '5.50B');
    assert.equal(formatQty(1_250_000), '1.25M');
    assert.equal(formatQty(25_000), '25.00K');
    assert.equal(formatQty(1234.567), '1,234.57');
    assert.equal(formatQty(2.5), '2.5000');
    assert.equal(formatQty(0.123456), '0.12346');
  });
});

describe('indicator math', () => {
  it('computes SMA, EMA, RSI, MACD, Bollinger, VWAP, ATR, and Stoch RSI K', () => {
    const candles = makeCandles(220, 100, 0.5);
    const closes = candles.map((c) => c.close);

    assert.equal(computeSMA([1, 2, 3], 5), null);
    assert.equal(computeSMA([1, 2, 3, 4, 5], 5), 3);

    const ema9 = computeEMA(closes, 9);
    assert.ok(ema9 !== null && ema9 > 190);

    const rsi = computeRSI(closes, 14);
    assert.equal(rsi, 100); // strictly monotonic uptrend

    const macd = computeMACD(closes, 12, 26, 9);
    assert.ok(macd !== null);
    assert.ok(Math.abs(macd.line - macd.signal - macd.histogram) < 1e-9);

    const bb = computeBollinger(closes, 20, 2);
    assert.ok(bb !== null && bb.upper > bb.middle && bb.middle > bb.lower);
    assert.ok(bb.percentB > 0.5 && bb.bandwidth > 0);

    const vwap = computeVWAP(candles, '15');
    assert.ok(vwap !== null && vwap > 100);

    const atr = computeATR(candles, 14);
    // high = close + 1.25, low = (close - 0.25) - 0.75 = close - 1.00 -> TR = 2.25
    assert.ok(atr !== null && Math.abs(atr - 2.25) < 0.05);
    assert.equal(computeATR(candles.slice(0, 10), 14), null);
    assert.equal(computeRSI(makeCandles(30, 100, -0.5).map((c) => c.close), 14), 0);

    const stoch = computeStochRSIK(closes, 14, 14, 3);
    assert.ok(stoch !== null && stoch >= 0 && stoch <= 100);

    const snap = computeIndicatorSnapshot('BINANCE:BTCUSDT', '15', candles);
    assert.ok(snap !== null);
    assert.equal(snap.candleCount, 220);
    assert.ok(snap.sma200 !== null);
    assert.ok(snap.volumeRatio !== null && snap.volumeRatio > 0);
  });
});

describe('symbol catalog and custom symbol parser', () => {
  it('has unique tvSymbol and binanceSymbol entries across DEFAULT_SYMBOLS', () => {
    const tvSet = new Set<string>();
    const binanceSet = new Set<string>();
    for (const sym of DEFAULT_SYMBOLS) {
      assert.ok(!tvSet.has(sym.tvSymbol), `duplicate tvSymbol: ${sym.tvSymbol}`);
      tvSet.add(sym.tvSymbol);
      if (sym.binanceSymbol) {
        assert.ok(!binanceSet.has(sym.binanceSymbol), `duplicate binanceSymbol: ${sym.binanceSymbol}`);
        binanceSet.add(sym.binanceSymbol);
      }
    }
    assert.ok(DEFAULT_SYMBOLS.length >= 140);
  });

  it('parses valid custom symbols and rejects unsafe or overly long inputs', () => {
    const bin = parseCustomSymbol('binance:wifusdt');
    assert.equal(bin?.tvSymbol, 'BINANCE:WIFUSDT');
    assert.equal(bin?.binanceSymbol, 'WIFUSDT');
    assert.equal(bin?.assetClass, 'crypto');

    const meme = parseCustomSymbol('BINANCE:PEPEUSDT');
    assert.equal(meme?.decimals, 8);

    const fx = parseCustomSymbol('eurusd');
    assert.equal(fx?.tvSymbol, 'FX:EURUSD');
    assert.equal(fx?.assetClass, 'forex');
    assert.equal(fx?.decimals, 5);

    const gold = parseCustomSymbol('XAUUSD');
    assert.equal(gold?.tvSymbol, 'TVC:GOLD');
    assert.equal(gold?.assetClass, 'commodities');

    const dxy = parseCustomSymbol('dxy');
    assert.equal(dxy?.tvSymbol, 'TVC:DXY');
    assert.equal(dxy?.assetClass, 'indices');

    assert.equal(parseCustomSymbol(''), null);
    assert.equal(parseCustomSymbol('javascript:alert(1)'), null);
    assert.equal(parseCustomSymbol('<script>'), null);
    assert.equal(parseCustomSymbol('A'.repeat(33)), null);
  });
});

describe('storage sanitization', () => {
  it('allow-lists fields, clamps values, drops invalid alerts/levels, and strips unknown keys', () => {
    const clean = sanitizePreferences({
      theme: 'solarized',
      activeSymbol: '<bad>',
      interval: '999',
      chartStyle: '88',
      timezone: 'Mars/Olympus',
      studies: ['VOL', 'UNKNOWN', 'VOL'],
      pollIntervalMs: 123,
      sidePanelWidth: 999,
      watchlistShowVol: 'yes',
      bottomPanelHeight: 9999,
      alertSoundEnabled: 'yes',
      __proto__: { polluted: true },
      extraUntrustedKey: 'drop-me',
      customSymbols: [
        { tvSymbol: 'BINANCE:WIFUSDT', display: 'WIF/USDT', exchange: 'BINANCE', assetClass: 'crypto', binanceSymbol: 'WIFUSDT', decimals: 4 },
        { tvSymbol: 'bad symbol!!', display: 'NO' },
      ],
      savedLevels: [
        { id: '1', tvSymbol: 'BINANCE:BTCUSDT', price: 90000, kind: 'support', label: 'floor', createdAt: 1000 },
        { id: '2', tvSymbol: 'BINANCE:BTCUSDT', price: -5, kind: 'support', label: 'bad', createdAt: 1000 },
      ],
      priceAlerts: [
        { id: 'a1', tvSymbol: 'BINANCE:BTCUSDT', condition: 'above', targetPrice: 120000, note: 'ATH', active: true, triggeredAt: null, createdAt: 1000 },
        { id: 'a2', tvSymbol: 'BINANCE:BTCUSDT', condition: 'below', targetPrice: 0, note: 'invalid', active: true, triggeredAt: null, createdAt: 1000 },
        { id: 'a3', tvSymbol: 'bad!!', condition: 'above', targetPrice: 10, note: 'invalid', active: true, triggeredAt: null, createdAt: 1000 },
      ],
    });

    assert.equal(clean.theme, 'dark');
    assert.equal(clean.activeSymbol, 'BINANCE:BTCUSDT');
    assert.equal(clean.interval, '15');
    assert.equal(clean.chartStyle, '1');
    assert.equal(clean.timezone, 'Etc/UTC');
    assert.deepEqual(clean.studies, ['VOL']);
    assert.equal(clean.pollIntervalMs, 5000);
    assert.equal(clean.sidePanelWidth, 440);
    assert.equal(clean.watchlistShowVol, false);
    assert.equal(clean.bottomPanelHeight, 520);
    assert.equal(clean.alertSoundEnabled, true);
    assert.equal('extraUntrustedKey' in clean, false);
    assert.equal(clean.customSymbols.length, 1);
    assert.equal(clean.savedLevels.length, 1);
    assert.equal(clean.priceAlerts.length, 1);
    assert.equal(clean.priceAlerts[0].targetPrice, 120000);

    const manyAlerts = Array.from({ length: 130 }, (_, i) => ({
      id: `cap-${i}`,
      tvSymbol: 'BINANCE:BTCUSDT',
      condition: 'above',
      targetPrice: 100000 + i,
      note: 'x'.repeat(80),
      active: true,
      triggeredAt: null,
      createdAt: 1000,
    }));
    const capped = sanitizePreferences({ priceAlerts: manyAlerts });
    assert.equal(capped.priceAlerts.length, 100);
    assert.equal(capped.priceAlerts[0].note.length, 60);
  });

  it('migrates legacy localStorage preferences transparently to TickPane key', () => {
    const store = new Map<string, string>();
    store.set(
      LEGACY_STORAGE_KEY,
      JSON.stringify({ theme: 'light', activeSymbol: 'BINANCE:ETHUSDT', sidePanelWidth: 360 }),
    );
    const fakeWindow = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => { store.set(k, v); },
        removeItem: (k: string) => { store.delete(k); },
      },
    };
    const prevWindow = (globalThis as { window?: unknown }).window;
    (globalThis as { window?: unknown }).window = fakeWindow;
    try {
      const loaded = loadPreferences();
      assert.equal(loaded.theme, 'light');
      assert.equal(loaded.activeSymbol, 'BINANCE:ETHUSDT');
      assert.equal(loaded.sidePanelWidth, 360);
      assert.ok(store.has(STORAGE_KEY));
      assert.equal(store.has(LEGACY_STORAGE_KEY), false);
    } finally {
      if (prevWindow === undefined) delete (globalThis as { window?: unknown }).window;
      else (globalThis as { window?: unknown }).window = prevWindow;
    }
  });
});

describe('demo paper trading engine', () => {
  it('executes market and limit orders, tracks PnL, fees, partial closes, and resets cleanly', () => {
    demoTradeStore.resetAccount(10_000);
    assert.equal(demoTradeStore.getSnapshot().cashBalance, 10_000);

    // Reject invalid SL above entry for long
    const bad = demoTradeStore.executeMarketOrder({
      tvSymbol: 'BINANCE:BTCUSDT',
      display: 'BTC/USDT',
      decimals: 2,
      side: 'long',
      notionalUsd: 2000,
      price: 50_000,
      leverage: 5,
      stopLoss: 51_000,
    });
    assert.equal(bad.ok, false);

    // Open 5x Long $5,000 notional at $50,000 -> margin $1,000 + fee $2.50
    const openRes = demoTradeStore.executeMarketOrder({
      tvSymbol: 'BINANCE:BTCUSDT',
      display: 'BTC/USDT',
      decimals: 2,
      side: 'long',
      notionalUsd: 5000,
      price: 50_000,
      leverage: 5,
      stopLoss: 48_000,
      takeProfit: 55_000,
    });
    assert.equal(openRes.ok, true);
    const snap1 = demoTradeStore.getSnapshot();
    assert.equal(snap1.positions.length, 1);
    assert.ok(Math.abs(snap1.cashBalance - (10_000 - 1002.5)) < 1e-6);

    const pos = snap1.positions[0];
    assert.ok(Math.abs(computeUnrealizedPnl(pos, 55_000) - 500) < 1e-6);
    assert.ok(computeLiquidationPrice(pos) < 50_000);

    // Close 50% at $55,000 -> gross +$250, fee $1.375
    const halfRec = demoTradeStore.closePosition(pos.id, 55_000, 'manual', 0.5);
    assert.ok(halfRec !== null);
    assert.ok(Math.abs(halfRec.pnl - (250 - 0.05 * 55_000 * 0.0005)) < 1e-6);
    assert.equal(demoTradeStore.getSnapshot().positions.length, 1);

    // Place & cancel limit order refunds reserved margin 100%
    const balBeforeLimit = demoTradeStore.getSnapshot().cashBalance;
    const lim = demoTradeStore.placeLimitOrder({
      tvSymbol: 'BINANCE:ETHUSDT',
      display: 'ETH/USDT',
      decimals: 2,
      side: 'short',
      notionalUsd: 1000,
      price: 3000,
      leverage: 2,
    });
    assert.equal(lim.ok, true);
    const ordId = demoTradeStore.getSnapshot().orders[0].id;
    assert.ok(demoTradeStore.getSnapshot().cashBalance < balBeforeLimit);
    demoTradeStore.cancelOrder(ordId);
    assert.ok(Math.abs(demoTradeStore.getSnapshot().cashBalance - balBeforeLimit) < 1e-6);

    // Sanitization drops corrupted entries
    const sanitized = sanitizeDemoAccount({
      startingBalance: -50,
      cashBalance: Number.NaN,
      positions: [{ tvSymbol: '<bad>', qty: 1, entryPrice: 100, margin: 50 }],
    });
    assert.equal(sanitized.startingBalance, 100_000);
    assert.equal(sanitized.positions.length, 0);
  });
});
