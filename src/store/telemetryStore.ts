import { APP_ENV } from '../config/env';
import type { ConnectionState, TvScriptStatus, WidgetTelemetry } from '../types/market';

type Listener = () => void;

const TV_SCRIPT_URL = APP_ENV.tvScriptUrl;

class TelemetryStore {
  private state: WidgetTelemetry = {
    scriptStatus: 'idle',
    scriptUrl: TV_SCRIPT_URL,
    scriptLoadAttempts: 0,
    scriptLoadLatencyMs: null,
    scriptError: null,
    simulateBlocked: false,
    widgetMountCount: 0,
    activeWidgetId: null,
    lastMountAt: null,
    lastMountReason: 'Not mounted yet',
    lastReloadSymbol: null,
    lastReloadInterval: null,
    pollTickCount: 0,
    pollTicksSinceMount: 0,
    lastPollAt: null,
    lastPollLatencyMs: null,
    lastPollError: null,
    wsMessageCount: 0,
    wsMessagesSinceMount: 0,
    lastWsMessageAt: null,
    wsReconnectCount: 0,
    rateLimitedUntil: null,
    connectionState: 'connecting',
    connectionDetail: 'Initializing market feeds…',
  };

  private listeners = new Set<Listener>();
  private lastNotify = 0;
  private pendingTimer: number | null = null;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): WidgetTelemetry => this.state;

  private emit(immediate = false) {
    if (immediate) {
      if (this.pendingTimer !== null) {
        window.clearTimeout(this.pendingTimer);
        this.pendingTimer = null;
      }
      this.lastNotify = performance.now();
      this.listeners.forEach((fn) => fn());
      return;
    }

    const elapsed = performance.now() - this.lastNotify;
    if (elapsed >= 250) {
      this.lastNotify = performance.now();
      this.listeners.forEach((fn) => fn());
    } else if (this.pendingTimer === null) {
      this.pendingTimer = window.setTimeout(() => {
        this.pendingTimer = null;
        this.lastNotify = performance.now();
        this.listeners.forEach((fn) => fn());
      }, 250 - elapsed);
    }
  }

  private update(patch: Partial<WidgetTelemetry>, immediate = false) {
    this.state = { ...this.state, ...patch };
    this.emit(immediate);
  }

  setScriptStatus(
    scriptStatus: TvScriptStatus,
    extra?: { error?: string | null; attempts?: number; latencyMs?: number | null },
  ) {
    this.update(
      {
        scriptStatus,
        scriptError: extra?.error !== undefined ? extra.error : this.state.scriptError,
        scriptLoadAttempts:
          extra?.attempts !== undefined ? extra.attempts : this.state.scriptLoadAttempts,
        scriptLoadLatencyMs:
          extra?.latencyMs !== undefined ? extra.latencyMs : this.state.scriptLoadLatencyMs,
      },
      true,
    );
  }

  setSimulateBlocked(simulateBlocked: boolean) {
    this.update({ simulateBlocked }, true);
  }

  recordWidgetMount(widgetId: string, symbol: string, interval: string, reason: string) {
    this.update(
      {
        widgetMountCount: this.state.widgetMountCount + 1,
        activeWidgetId: widgetId,
        lastMountAt: Date.now(),
        lastMountReason: reason,
        lastReloadSymbol: symbol,
        lastReloadInterval: interval,
        pollTicksSinceMount: 0,
        wsMessagesSinceMount: 0,
      },
      true,
    );
  }

  recordPollSuccess(latencyMs: number) {
    this.update(
      {
        pollTickCount: this.state.pollTickCount + 1,
        pollTicksSinceMount: this.state.pollTicksSinceMount + 1,
        lastPollAt: Date.now(),
        lastPollLatencyMs: Math.round(latencyMs),
        lastPollError: null,
      },
      true,
    );
  }

  recordPollError(error: string, rateLimitedUntil?: number | null) {
    this.update(
      {
        lastPollAt: Date.now(),
        lastPollError: error,
        rateLimitedUntil: rateLimitedUntil !== undefined ? rateLimitedUntil : this.state.rateLimitedUntil,
      },
      true,
    );
  }

  recordWsMessage() {
    this.state = {
      ...this.state,
      wsMessageCount: this.state.wsMessageCount + 1,
      wsMessagesSinceMount: this.state.wsMessagesSinceMount + 1,
      lastWsMessageAt: Date.now(),
    };
    this.emit(false);
  }

  recordWsReconnect() {
    this.update({ wsReconnectCount: this.state.wsReconnectCount + 1 }, true);
  }

  setConnectionState(connectionState: ConnectionState, connectionDetail: string) {
    if (
      this.state.connectionState === connectionState &&
      this.state.connectionDetail === connectionDetail
    ) {
      return;
    }
    this.update({ connectionState, connectionDetail }, true);
  }
}

export const telemetryStore = new TelemetryStore();
