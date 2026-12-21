import {
  computeUnrealizedPnl,
  demoTradeStore,
} from '../store/demoTradeStore';
import { marketStore } from '../store/marketStore';
import type { DemoTradeEvent } from '../types/demo';
import { formatPrice } from '../utils/format';

type Listener = () => void;

/**
 * Decoupled background paper-trading execution engine.
 * Evaluates pending demo limit orders, stop-losses, take-profits, and isolated liquidations
 * against live Binance quotes in marketStore.
 * Strictly isolated from TradingViewChart so demo executions never remount the iframe.
 */
class DemoTradeService {
  private started = false;
  private unsubQuotes: (() => void) | null = null;
  private events: DemoTradeEvent[] = [];
  private listeners = new Set<Listener>();

  subscribeEvents = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getEvents = (): DemoTradeEvent[] => this.events;

  pushEvent(event: Omit<DemoTradeEvent, 'id' | 'timestamp'>) {
    const item: DemoTradeEvent = {
      ...event,
      id: `de-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: Date.now(),
    };
    this.events = [item, ...this.events].slice(0, 4);
    this.listeners.forEach((fn) => fn());
    window.setTimeout(() => this.dismissEvent(item.id), 6500);
  }

  dismissEvent(id: string) {
    const next = this.events.filter((e) => e.id !== id);
    if (next.length === this.events.length) return;
    this.events = next;
    this.listeners.forEach((fn) => fn());
  }

  start() {
    if (this.started) return;
    this.started = true;
    this.unsubQuotes = marketStore.subscribeAllQuotes(() => {
      this.evaluate();
    });
  }

  stop() {
    if (!this.started) return;
    this.started = false;
    this.unsubQuotes?.();
    this.unsubQuotes = null;
  }

  evaluate() {
    const acct = demoTradeStore.getSnapshot();
    if (!acct.enabled) return;

    // 1. Evaluate pending limit orders
    for (const order of [...acct.orders]) {
      const q = marketStore.getQuote(order.tvSymbol);
      if (!q || q.freshness !== 'live' || !Number.isFinite(q.price)) continue;
      const hit =
        order.side === 'long' ? q.price <= order.limitPrice : q.price >= order.limitPrice;
      if (!hit) continue;

      const filled = demoTradeStore.fillLimitOrder(order.id);
      if (filled) {
        this.pushEvent({
          tvSymbol: filled.tvSymbol,
          title: `DEMO LIMIT FILLED · ${filled.display}`,
          detail: `${filled.side.toUpperCase()} ${filled.leverage}x @ ${formatPrice(filled.limitPrice, filled.decimals)}`,
          tone: 'info',
        });
      }
    }

    // 2. Evaluate open positions for TP / SL / Isolated Liquidation
    const latest = demoTradeStore.getSnapshot();
    for (const pos of [...latest.positions]) {
      const q = marketStore.getQuote(pos.tvSymbol);
      if (!q || q.freshness !== 'live' || !Number.isFinite(q.price)) continue;
      const mark = q.price;

      const hitTp =
        pos.takeProfit !== null &&
        (pos.side === 'long' ? mark >= pos.takeProfit : mark <= pos.takeProfit);
      const hitSl =
        pos.stopLoss !== null &&
        (pos.side === 'long' ? mark <= pos.stopLoss : mark >= pos.stopLoss);

      if (hitTp) {
        const rec = demoTradeStore.closePosition(pos.id, mark, 'tp');
        if (rec) {
          this.pushEvent({
            tvSymbol: pos.tvSymbol,
            title: `DEMO TP HIT · ${pos.display}`,
            detail: `Closed ${pos.side.toUpperCase()} @ ${formatPrice(mark, pos.decimals)} (${rec.pnl >= 0 ? '+' : ''}$${rec.pnl.toFixed(2)})`,
            tone: rec.pnl >= 0 ? 'up' : 'down',
          });
        }
        continue;
      }

      if (hitSl) {
        const rec = demoTradeStore.closePosition(pos.id, mark, 'sl');
        if (rec) {
          this.pushEvent({
            tvSymbol: pos.tvSymbol,
            title: `DEMO SL HIT · ${pos.display}`,
            detail: `Stopped ${pos.side.toUpperCase()} @ ${formatPrice(mark, pos.decimals)} (${rec.pnl >= 0 ? '+' : ''}$${rec.pnl.toFixed(2)})`,
            tone: rec.pnl >= 0 ? 'up' : 'down',
          });
        }
        continue;
      }

      // Isolated liquidation at 95% margin loss
      const uPnL = computeUnrealizedPnl(pos, mark);
      if (pos.margin + uPnL <= pos.margin * 0.05) {
        const rec = demoTradeStore.closePosition(pos.id, mark, 'liq');
        if (rec) {
          this.pushEvent({
            tvSymbol: pos.tvSymbol,
            title: `DEMO LIQUIDATED · ${pos.display}`,
            detail: `${pos.side.toUpperCase()} ${pos.leverage}x liquidated @ ${formatPrice(mark, pos.decimals)}`,
            tone: 'down',
          });
        }
      }
    }
  }
}

export const demoTradeService = new DemoTradeService();
