import type {
  DemoAccountState,
  DemoCloseReason,
  DemoOrder,
  DemoPosition,
  DemoSide,
  DemoTradeRecord,
} from '../types/demo';

export const DEMO_STORAGE_KEY = 'tickpane_demo_account_v1';
export const DEMO_DEFAULT_BALANCE = 100_000;
export const DEMO_DEFAULT_FEE_RATE = 0.0005; // 0.05% paper trading fee
export const DEMO_LEVERAGE_OPTIONS = [1, 2, 5, 10, 20] as const;

const TV_SYMBOL_RE = /^[A-Z0-9._-]+(:[A-Z0-9._/-]+)?$/;
const VALID_LEVERAGES = new Set<number>(DEMO_LEVERAGE_OPTIONS);
const VALID_REASONS = new Set<string>(['manual', 'tp', 'sl', 'liq']);

type Listener = () => void;

export function getDefaultDemoAccount(startingBalance = DEMO_DEFAULT_BALANCE): DemoAccountState {
  const safeBal = Number.isFinite(startingBalance) && startingBalance >= 100
    ? Math.min(10_000_000, Math.round(startingBalance * 100) / 100)
    : DEMO_DEFAULT_BALANCE;
  return {
    version: 1,
    enabled: true,
    startingBalance: safeBal,
    cashBalance: safeBal,
    feeRate: DEMO_DEFAULT_FEE_RATE,
    positions: [],
    orders: [],
    history: [],
  };
}

function isSafeSym(val: unknown): val is string {
  return typeof val === 'string' && val.length >= 1 && val.length <= 32 && TV_SYMBOL_RE.test(val);
}

function finitePos(val: unknown): number | null {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function sanitizePositions(input: unknown): DemoPosition[] {
  if (!Array.isArray(input)) return [];
  const out: DemoPosition[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const o = raw as Record<string, unknown>;
    const tvSymbol = typeof o.tvSymbol === 'string' ? o.tvSymbol.trim().toUpperCase() : '';
    if (!isSafeSym(tvSymbol)) continue;
    const qty = finitePos(o.qty);
    const entryPrice = finitePos(o.entryPrice);
    const margin = finitePos(o.margin);
    if (!qty || !entryPrice || !margin) continue;
    const side: DemoSide = o.side === 'short' ? 'short' : 'long';
    const leverage = typeof o.leverage === 'number' && VALID_LEVERAGES.has(o.leverage) ? o.leverage : 1;
    const decimals = typeof o.decimals === 'number' && Number.isInteger(o.decimals)
      ? Math.max(0, Math.min(8, o.decimals))
      : 2;
    const stopLoss = finitePos(o.stopLoss);
    const takeProfit = finitePos(o.takeProfit);
    out.push({
      id: typeof o.id === 'string' && o.id.trim() ? o.id.trim().slice(0, 48) : `pos-${Date.now()}-${out.length}`,
      tvSymbol,
      display: typeof o.display === 'string' && o.display.trim() ? o.display.trim().slice(0, 24) : tvSymbol,
      decimals,
      side,
      qty,
      entryPrice,
      leverage,
      margin,
      stopLoss,
      takeProfit,
      openedAt: finitePos(o.openedAt) ?? Date.now(),
    });
    if (out.length >= 50) break;
  }
  return out;
}

function sanitizeOrders(input: unknown): DemoOrder[] {
  if (!Array.isArray(input)) return [];
  const out: DemoOrder[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const o = raw as Record<string, unknown>;
    const tvSymbol = typeof o.tvSymbol === 'string' ? o.tvSymbol.trim().toUpperCase() : '';
    if (!isSafeSym(tvSymbol)) continue;
    const qty = finitePos(o.qty);
    const limitPrice = finitePos(o.limitPrice);
    const reservedMargin = finitePos(o.reservedMargin);
    if (!qty || !limitPrice || !reservedMargin) continue;
    const side: DemoSide = o.side === 'short' ? 'short' : 'long';
    const leverage = typeof o.leverage === 'number' && VALID_LEVERAGES.has(o.leverage) ? o.leverage : 1;
    const decimals = typeof o.decimals === 'number' && Number.isInteger(o.decimals)
      ? Math.max(0, Math.min(8, o.decimals))
      : 2;
    out.push({
      id: typeof o.id === 'string' && o.id.trim() ? o.id.trim().slice(0, 48) : `ord-${Date.now()}-${out.length}`,
      tvSymbol,
      display: typeof o.display === 'string' && o.display.trim() ? o.display.trim().slice(0, 24) : tvSymbol,
      decimals,
      side,
      qty,
      limitPrice,
      leverage,
      reservedMargin,
      stopLoss: finitePos(o.stopLoss),
      takeProfit: finitePos(o.takeProfit),
      createdAt: finitePos(o.createdAt) ?? Date.now(),
    });
    if (out.length >= 50) break;
  }
  return out;
}

function sanitizeHistory(input: unknown): DemoTradeRecord[] {
  if (!Array.isArray(input)) return [];
  const out: DemoTradeRecord[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const o = raw as Record<string, unknown>;
    const tvSymbol = typeof o.tvSymbol === 'string' ? o.tvSymbol.trim().toUpperCase() : '';
    if (!isSafeSym(tvSymbol)) continue;
    const qty = finitePos(o.qty);
    const entryPrice = finitePos(o.entryPrice);
    const exitPrice = finitePos(o.exitPrice);
    const margin = finitePos(o.margin);
    if (!qty || !entryPrice || !exitPrice || !margin) continue;
    const pnl = Number(o.pnl);
    const roePct = Number(o.roePct);
    const fee = Number(o.fee);
    if (!Number.isFinite(pnl) || !Number.isFinite(roePct) || !Number.isFinite(fee)) continue;
    const side: DemoSide = o.side === 'short' ? 'short' : 'long';
    const leverage = typeof o.leverage === 'number' && VALID_LEVERAGES.has(o.leverage) ? o.leverage : 1;
    const decimals = typeof o.decimals === 'number' && Number.isInteger(o.decimals)
      ? Math.max(0, Math.min(8, o.decimals))
      : 2;
    const reason: DemoCloseReason =
      typeof o.reason === 'string' && VALID_REASONS.has(o.reason) ? (o.reason as DemoCloseReason) : 'manual';
    out.push({
      id: typeof o.id === 'string' && o.id.trim() ? o.id.trim().slice(0, 48) : `tr-${Date.now()}-${out.length}`,
      tvSymbol,
      display: typeof o.display === 'string' && o.display.trim() ? o.display.trim().slice(0, 24) : tvSymbol,
      decimals,
      side,
      qty,
      entryPrice,
      exitPrice,
      leverage,
      margin,
      fee: Math.max(0, fee),
      pnl,
      roePct,
      reason,
      openedAt: finitePos(o.openedAt) ?? Date.now(),
      closedAt: finitePos(o.closedAt) ?? Date.now(),
    });
    if (out.length >= 200) break;
  }
  return out;
}

export function sanitizeDemoAccount(raw: unknown): DemoAccountState {
  const defaults = getDefaultDemoAccount();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults;
  const o = raw as Record<string, unknown>;
  const startingBalance = finitePos(o.startingBalance)
    ? Math.min(10_000_000, Math.max(100, Number(o.startingBalance)))
    : defaults.startingBalance;
  const rawCash = Number(o.cashBalance);
  const cashBalance = Number.isFinite(rawCash) && rawCash >= 0 ? Math.min(1e9, rawCash) : startingBalance;
  const rawFee = Number(o.feeRate);
  const feeRate = Number.isFinite(rawFee) && rawFee >= 0 && rawFee <= 0.01 ? rawFee : defaults.feeRate;

  return {
    version: 1,
    enabled: typeof o.enabled === 'boolean' ? o.enabled : true,
    startingBalance,
    cashBalance,
    feeRate,
    positions: sanitizePositions(o.positions),
    orders: sanitizeOrders(o.orders),
    history: sanitizeHistory(o.history),
  };
}

function loadDemoAccount(): DemoAccountState {
  if (typeof window === 'undefined') return getDefaultDemoAccount();
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return getDefaultDemoAccount();
    return sanitizeDemoAccount(JSON.parse(raw));
  } catch {
    return getDefaultDemoAccount();
  }
}

function saveDemoAccount(state: DemoAccountState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function computeUnrealizedPnl(pos: DemoPosition, markPrice: number): number {
  return pos.side === 'long'
    ? (markPrice - pos.entryPrice) * pos.qty
    : (pos.entryPrice - markPrice) * pos.qty;
}

export function computeLiquidationPrice(pos: DemoPosition): number {
  const buffer = (1 / pos.leverage) * 0.95;
  if (pos.side === 'long') {
    return Math.max(0, pos.entryPrice * (1 - buffer));
  }
  return pos.entryPrice * (1 + buffer);
}

export interface PlaceOrderInput {
  tvSymbol: string;
  display: string;
  decimals: number;
  side: DemoSide;
  notionalUsd: number;
  price: number;
  leverage: number;
  stopLoss?: number | null;
  takeProfit?: number | null;
}

export type OrderResult = { ok: true; message: string } | { ok: false; error: string };

class DemoTradeStore {
  private state: DemoAccountState = loadDemoAccount();
  private listeners = new Set<Listener>();

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): DemoAccountState => this.state;

  private commit(next: DemoAccountState) {
    this.state = next;
    saveDemoAccount(next);
    this.listeners.forEach((fn) => fn());
  }

  setEnabled(enabled: boolean) {
    if (this.state.enabled === enabled) return;
    this.commit({ ...this.state, enabled });
  }

  resetAccount(startingBalance = this.state.startingBalance) {
    const next = getDefaultDemoAccount(startingBalance);
    next.enabled = this.state.enabled;
    this.commit(next);
  }

  /** Execute a simulated Market order immediately against a real live quote price. */
  executeMarketOrder(input: PlaceOrderInput): OrderResult {
    const err = this.validateOrderInput(input);
    if (err) return { ok: false, error: err };

    const { tvSymbol, display, decimals, side, notionalUsd, price, leverage } = input;
    const stopLoss = input.stopLoss ?? null;
    const takeProfit = input.takeProfit ?? null;
    const qty = notionalUsd / price;
    const margin = notionalUsd / leverage;
    const openFee = notionalUsd * this.state.feeRate;
    const totalCost = margin + openFee;

    if (totalCost > this.state.cashBalance + 1e-6) {
      return { ok: false, error: 'Insufficient demo margin available.' };
    }

    const existing = this.state.positions.find((p) => p.tvSymbol === tvSymbol && p.side === side);
    let positions: DemoPosition[];
    if (existing) {
      const nextQty = existing.qty + qty;
      const nextEntry = (existing.qty * existing.entryPrice + qty * price) / nextQty;
      const nextMargin = existing.margin + margin;
      const effLev = Math.max(1, Math.min(20, Math.round((nextQty * nextEntry) / nextMargin)));
      positions = this.state.positions.map((p) =>
        p.id === existing.id
          ? {
              ...p,
              qty: nextQty,
              entryPrice: nextEntry,
              margin: nextMargin,
              leverage: VALID_LEVERAGES.has(effLev) ? effLev : p.leverage,
              stopLoss: stopLoss ?? p.stopLoss,
              takeProfit: takeProfit ?? p.takeProfit,
            }
          : p,
      );
    } else {
      if (this.state.positions.length >= 50) {
        return { ok: false, error: 'Maximum of 50 simultaneous demo positions reached.' };
      }
      const pos: DemoPosition = {
        id: `pos-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        tvSymbol,
        display,
        decimals,
        side,
        qty,
        entryPrice: price,
        leverage,
        margin,
        stopLoss,
        takeProfit,
        openedAt: Date.now(),
      };
      positions = [pos, ...this.state.positions];
    }

    this.commit({
      ...this.state,
      cashBalance: Math.max(0, this.state.cashBalance - totalCost),
      positions,
    });
    return {
      ok: true,
      message: `${side === 'long' ? 'Bought' : 'Shorted'} ${display} (${leverage}x) at ${price}`,
    };
  }

  /** Place a pending paper Limit order that reserves margin until filled or cancelled. */
  placeLimitOrder(input: PlaceOrderInput): OrderResult {
    const err = this.validateOrderInput(input);
    if (err) return { ok: false, error: err };
    if (this.state.orders.length >= 50) {
      return { ok: false, error: 'Maximum of 50 open demo limit orders reached.' };
    }

    const { tvSymbol, display, decimals, side, notionalUsd, price, leverage } = input;
    const qty = notionalUsd / price;
    const margin = notionalUsd / leverage;
    const openFee = notionalUsd * this.state.feeRate;
    const reservedMargin = margin + openFee;

    if (reservedMargin > this.state.cashBalance + 1e-6) {
      return { ok: false, error: 'Insufficient demo margin available.' };
    }

    const order: DemoOrder = {
      id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tvSymbol,
      display,
      decimals,
      side,
      qty,
      limitPrice: price,
      leverage,
      reservedMargin,
      stopLoss: input.stopLoss ?? null,
      takeProfit: input.takeProfit ?? null,
      createdAt: Date.now(),
    };

    this.commit({
      ...this.state,
      cashBalance: Math.max(0, this.state.cashBalance - reservedMargin),
      orders: [order, ...this.state.orders],
    });
    return {
      ok: true,
      message: `Placed ${side.toUpperCase()} limit on ${display} @ ${price}`,
    };
  }

  cancelOrder(orderId: string): boolean {
    const target = this.state.orders.find((o) => o.id === orderId);
    if (!target) return false;
    this.commit({
      ...this.state,
      cashBalance: this.state.cashBalance + target.reservedMargin,
      orders: this.state.orders.filter((o) => o.id !== orderId),
    });
    return true;
  }

  /** Convert a triggered limit order into an open position using its already-reserved margin. */
  fillLimitOrder(orderId: string): DemoOrder | null {
    const order = this.state.orders.find((o) => o.id === orderId);
    if (!order) return null;
    const notional = order.qty * order.limitPrice;
    const margin = notional / order.leverage;
    const existing = this.state.positions.find(
      (p) => p.tvSymbol === order.tvSymbol && p.side === order.side,
    );

    let positions: DemoPosition[];
    if (existing) {
      const nextQty = existing.qty + order.qty;
      const nextEntry = (existing.qty * existing.entryPrice + order.qty * order.limitPrice) / nextQty;
      positions = this.state.positions.map((p) =>
        p.id === existing.id
          ? {
              ...p,
              qty: nextQty,
              entryPrice: nextEntry,
              margin: existing.margin + margin,
              stopLoss: order.stopLoss ?? p.stopLoss,
              takeProfit: order.takeProfit ?? p.takeProfit,
            }
          : p,
      );
    } else {
      const pos: DemoPosition = {
        id: `pos-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        tvSymbol: order.tvSymbol,
        display: order.display,
        decimals: order.decimals,
        side: order.side,
        qty: order.qty,
        entryPrice: order.limitPrice,
        leverage: order.leverage,
        margin,
        stopLoss: order.stopLoss,
        takeProfit: order.takeProfit,
        openedAt: Date.now(),
      };
      positions = [pos, ...this.state.positions];
    }

    this.commit({
      ...this.state,
      orders: this.state.orders.filter((o) => o.id !== orderId),
      positions,
    });
    return order;
  }

  updatePositionRisk(positionId: string, stopLoss: number | null, takeProfit: number | null) {
    const positions = this.state.positions.map((p) =>
      p.id === positionId ? { ...p, stopLoss, takeProfit } : p,
    );
    this.commit({ ...this.state, positions });
  }

  closePosition(
    positionId: string,
    exitPrice: number,
    reason: DemoCloseReason = 'manual',
    fraction = 1,
  ): DemoTradeRecord | null {
    if (!Number.isFinite(exitPrice) || exitPrice <= 0) return null;
    const pos = this.state.positions.find((p) => p.id === positionId);
    if (!pos) return null;

    const frac = Math.max(0.1, Math.min(1, fraction));
    const closeQty = pos.qty * frac;
    const closeMargin = pos.margin * frac;
    const grossPnl =
      pos.side === 'long'
        ? (exitPrice - pos.entryPrice) * closeQty
        : (pos.entryPrice - exitPrice) * closeQty;
    const closeFee = closeQty * exitPrice * this.state.feeRate;
    const netPnl = reason === 'liq' ? -closeMargin : grossPnl - closeFee;
    const returned = Math.max(0, closeMargin + netPnl);
    const roePct = closeMargin > 0 ? (netPnl / closeMargin) * 100 : 0;

    const record: DemoTradeRecord = {
      id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      tvSymbol: pos.tvSymbol,
      display: pos.display,
      decimals: pos.decimals,
      side: pos.side,
      qty: closeQty,
      entryPrice: pos.entryPrice,
      exitPrice,
      leverage: pos.leverage,
      margin: closeMargin,
      fee: closeFee,
      pnl: netPnl,
      roePct,
      reason,
      openedAt: pos.openedAt,
      closedAt: Date.now(),
    };

    const positions =
      frac >= 0.999
        ? this.state.positions.filter((p) => p.id !== positionId)
        : this.state.positions.map((p) =>
            p.id === positionId
              ? { ...p, qty: pos.qty - closeQty, margin: pos.margin - closeMargin }
              : p,
          );

    this.commit({
      ...this.state,
      cashBalance: this.state.cashBalance + returned,
      positions,
      history: [record, ...this.state.history].slice(0, 200),
    });
    return record;
  }

  private validateOrderInput(input: PlaceOrderInput): string | null {
    if (!Number.isFinite(input.price) || input.price <= 0) {
      return 'Valid positive execution price is required.';
    }
    if (!Number.isFinite(input.notionalUsd) || input.notionalUsd < 5) {
      return 'Minimum demo order size is $5.00 notional.';
    }
    if (!VALID_LEVERAGES.has(input.leverage)) {
      return 'Unsupported leverage setting.';
    }
    const { side, price, stopLoss, takeProfit } = input;
    if (stopLoss !== null && stopLoss !== undefined) {
      if (!Number.isFinite(stopLoss) || stopLoss <= 0) return 'Invalid Stop Loss price.';
      if (side === 'long' && stopLoss >= price) return 'Long Stop Loss must be below entry price.';
      if (side === 'short' && stopLoss <= price) return 'Short Stop Loss must be above entry price.';
    }
    if (takeProfit !== null && takeProfit !== undefined) {
      if (!Number.isFinite(takeProfit) || takeProfit <= 0) return 'Invalid Take Profit price.';
      if (side === 'long' && takeProfit <= price) return 'Long Take Profit must be above entry price.';
      if (side === 'short' && takeProfit >= price) return 'Short Take Profit must be below entry price.';
    }
    return null;
  }
}

export const demoTradeStore = new DemoTradeStore();
