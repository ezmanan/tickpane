import { APP_ENV } from '../config/env';
import { telemetryStore } from '../store/telemetryStore';

export interface TradingViewWidgetOptions {
  autosize?: boolean;
  symbol: string;
  interval: string;
  timezone: string;
  theme: 'dark' | 'light';
  style: string;
  locale: string;
  toolbar_bg?: string;
  enable_publishing: boolean;
  allow_symbol_change: boolean;
  hide_top_toolbar: boolean;
  hide_side_toolbar: boolean;
  hide_legend?: boolean;
  save_image?: boolean;
  container_id: string;
  studies?: string[];
  withdateranges?: boolean;
  details?: boolean;
  hotlist?: boolean;
  calendar?: boolean;
  show_popup_button?: boolean;
  popup_width?: string;
  popup_height?: string;
  disabled_features?: string[];
  enabled_features?: string[];
}

export interface TradingViewWidgetInstance {
  remove?: () => void;
}

declare global {
  interface Window {
    TradingView?: {
      widget: new (options: TradingViewWidgetOptions) => TradingViewWidgetInstance;
    };
  }
}

export const TV_SCRIPT_URL = APP_ENV.tvScriptUrl;
const SCRIPT_ELEMENT_ID = 'apexterm-tradingview-tv-js';
const LOAD_TIMEOUT_MS = 12000;

let inFlightPromise: Promise<void> | null = null;
let attemptCount = 0;

function isWidgetConstructorReady(): boolean {
  return typeof window !== 'undefined' && typeof window.TradingView?.widget === 'function';
}

function removeStaleScriptElement() {
  const existing = document.getElementById(SCRIPT_ELEMENT_ID);
  if (existing && existing.parentNode) {
    existing.parentNode.removeChild(existing);
  }
}

/**
 * Lazy singleton loader for official TradingView tv.js.
 * - Never executes until the charting interface is opened.
 * - Deduplicates concurrent load requests.
 * - Detects offline state, timeouts, and blocked scripts cleanly.
 * - Supports safe retries with clean DOM cleanup.
 */
export function loadTradingViewScript(options?: { forceRetry?: boolean }): Promise<void> {
  const telemetry = telemetryStore.getSnapshot();

  if (telemetry.simulateBlocked) {
    telemetryStore.setScriptStatus('blocked', {
      error: 'Simulated blocked script mode is active (use "Restore TradingView" to test recovery).',
      attempts: attemptCount,
    });
    return Promise.reject(new Error('TradingView script blocked (simulated)'));
  }

  if (isWidgetConstructorReady()) {
    telemetryStore.setScriptStatus('ready', { error: null });
    return Promise.resolve();
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    telemetryStore.setScriptStatus('offline', {
      error: 'Browser is offline. TradingView cannot be loaded until connectivity is restored.',
      attempts: attemptCount,
    });
    return Promise.reject(new Error('Offline'));
  }

  if (inFlightPromise) {
    return inFlightPromise;
  }

  if (options?.forceRetry && !isWidgetConstructorReady()) {
    removeStaleScriptElement();
  }

  attemptCount += 1;
  const startedAt = performance.now();
  telemetryStore.setScriptStatus('loading', {
    error: null,
    attempts: attemptCount,
    latencyMs: null,
  });

  inFlightPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.id = SCRIPT_ELEMENT_ID;
    script.src = TV_SCRIPT_URL;
    script.async = true;
    script.type = 'text/javascript';
    script.crossOrigin = 'anonymous';

    let settled = false;
    const timeoutId = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      inFlightPromise = null;
      removeStaleScriptElement();
      telemetryStore.setScriptStatus('blocked', {
        error: `Timed out after ${LOAD_TIMEOUT_MS / 1000}s loading s3.tradingview.com/tv.js (slow network, firewall, or blocker).`,
        attempts: attemptCount,
        latencyMs: Math.round(performance.now() - startedAt),
      });
      reject(new Error('TradingView script load timed out'));
    }, LOAD_TIMEOUT_MS);

    script.onload = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      inFlightPromise = null;
      const latencyMs = Math.round(performance.now() - startedAt);
      if (isWidgetConstructorReady()) {
        telemetryStore.setScriptStatus('ready', {
          error: null,
          attempts: attemptCount,
          latencyMs,
        });
        resolve();
      } else {
        telemetryStore.setScriptStatus('error', {
          error: 'Script loaded, but window.TradingView.widget constructor was not exposed.',
          attempts: attemptCount,
          latencyMs,
        });
        reject(new Error('TradingView widget constructor missing'));
      }
    };

    script.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      inFlightPromise = null;
      removeStaleScriptElement();
      const offline = typeof navigator !== 'undefined' && !navigator.onLine;
      telemetryStore.setScriptStatus(offline ? 'offline' : 'blocked', {
        error: offline
          ? 'Network offline while loading TradingView script.'
          : 'Failed to load https://s3.tradingview.com/tv.js (may be blocked by an ad-blocker, DNS filter, or corporate proxy).',
        attempts: attemptCount,
        latencyMs: Math.round(performance.now() - startedAt),
      });
      reject(new Error('TradingView script failed to load'));
    };

    document.head.appendChild(script);
  });

  return inFlightPromise;
}

export function resetSimulatedBlock(): void {
  telemetryStore.setSimulateBlocked(false);
  if (isWidgetConstructorReady()) {
    telemetryStore.setScriptStatus('ready', { error: null });
  } else {
    telemetryStore.setScriptStatus('idle', { error: null });
  }
}
