import { marketStore } from '../store/marketStore';
import { preferencesStore } from '../store/preferencesStore';
import type { PriceAlert } from '../types/market';
import { formatPrice } from '../utils/format';

export interface AlertToast {
  id: string;
  tvSymbol: string;
  display: string;
  condition: PriceAlert['condition'];
  targetPrice: number;
  livePrice: number;
  decimals: number;
  note: string;
  triggeredAt: number;
}

type Listener = () => void;

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.29);
    osc.onended = () => {
      void ctx.close();
    };
  } catch {
    // Browser autoplay policies may block Web Audio until user gesture
  }
}

function showBrowserNotification(toast: AlertToast) {
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const dir = toast.condition === 'above' ? 'crossed above' : 'crossed below';
    new Notification(`ApexTerm Alert: ${toast.display}`, {
      body: `${dir} ${formatPrice(toast.targetPrice, toast.decimals)} (now ${formatPrice(toast.livePrice, toast.decimals)})${toast.note ? ` · ${toast.note}` : ''}`,
    });
  } catch {
    // Ignore unsupported notification environments
  }
}

/**
 * Evaluates user-defined local price alerts against live quotes in marketStore.
 * Completely decoupled from TradingViewChart so alerts never remount the iframe.
 */
class PriceAlertService {
  private started = false;
  private unsubQuotes: (() => void) | null = null;
  private toasts: AlertToast[] = [];
  private listeners = new Set<Listener>();

  subscribeToasts = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getToasts = (): AlertToast[] => this.toasts;

  dismissToast(id: string) {
    const next = this.toasts.filter((t) => t.id !== id);
    if (next.length === this.toasts.length) return;
    this.toasts = next;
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
    const prefs = preferencesStore.getSnapshot();
    const activeAlerts = prefs.priceAlerts.filter((a) => a.active);
    if (activeAlerts.length === 0) return;

    const triggered: AlertToast[] = [];
    for (const alert of activeAlerts) {
      const quote = marketStore.getQuote(alert.tvSymbol);
      if (!quote || quote.freshness !== 'live' || !Number.isFinite(quote.price)) continue;

      const hit =
        alert.condition === 'above'
          ? quote.price >= alert.targetPrice
          : quote.price <= alert.targetPrice;
      if (!hit) continue;

      const now = Date.now();
      preferencesStore.triggerPriceAlert(alert.id, now);
      const meta = preferencesStore.findSymbol(alert.tvSymbol);
      triggered.push({
        id: alert.id,
        tvSymbol: alert.tvSymbol,
        display: meta?.display ?? alert.tvSymbol,
        condition: alert.condition,
        targetPrice: alert.targetPrice,
        livePrice: quote.price,
        decimals: meta?.decimals ?? 2,
        note: alert.note,
        triggeredAt: now,
      });
    }

    if (triggered.length > 0) {
      this.toasts = [...triggered, ...this.toasts].slice(0, 5);
      this.listeners.forEach((fn) => fn());
      if (prefs.alertSoundEnabled) {
        playChime();
      }
      for (const toast of triggered) {
        showBrowserNotification(toast);
      }
    }
  }
}

export const priceAlertService = new PriceAlertService();
