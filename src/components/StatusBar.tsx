import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Bell, Lock, Radio } from 'lucide-react';
import { telemetryStore } from '../store/telemetryStore';

const UtcClock: React.FC = React.memo(() => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const d = new Date(now);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  const ss = String(d.getUTCSeconds()).padStart(2, '0');

  return <span className="status-clock mono">{hh}:{mm}:{ss} UTC</span>;
});

interface StatusBarProps {
  activeAlertCount: number;
  activeSymbolDisplay: string;
}

/**
 * Isolated institutional bottom status bar.
 * Subscribes to telemetryStore internally so live poll/WS ticks never re-render App or TradingViewChart.
 */
export const StatusBar: React.FC<StatusBarProps> = React.memo(({ activeAlertCount, activeSymbolDisplay }) => {
  const t = useSyncExternalStore(telemetryStore.subscribe, telemetryStore.getSnapshot);

  const connCls =
    t.connectionState === 'live-ws' || t.connectionState === 'live-rest'
      ? 'text-up'
      : t.connectionState === 'offline' || t.connectionState === 'error'
        ? 'text-down'
        : 'text-warn';

  const connLabel =
    t.connectionState === 'live-ws'
      ? 'FEED LIVE'
      : t.connectionState === 'live-rest'
        ? 'REST POLL'
        : t.connectionState.toUpperCase();

  return (
    <footer className="terminal-footer" role="contentinfo" aria-label="Terminal status bar">
      <div className="footer-left">
        <span className={`status-item ${connCls}`} title={t.connectionDetail}>
          <Radio size={11} />
          <span className="mono">{connLabel}</span>
        </span>

        <span className="status-sep hide-sm" />

        <span className="status-item mono hide-sm" title="Latest Binance REST response latency">
          <span className="text-muted">LAT</span>
          <span>{t.lastPollLatencyMs !== null ? `${t.lastPollLatencyMs}ms` : '—'}</span>
        </span>

        <span className="status-sep hide-md" />

        <span
          className="status-item mono hide-md"
          title={`TradingView iframe mount count: ${t.widgetMountCount} · Polls since mount: ${t.pollTicksSinceMount}`}
        >
          <Lock size={10} className="text-up" />
          <span className="text-muted">IFRAME</span>
          <span className="text-up">{t.widgetMountCount}x</span>
          <span className="text-muted hide-lg">({t.pollTicksSinceMount} polls)</span>
        </span>

        {activeAlertCount > 0 && (
          <>
            <span className="status-sep hide-md" />
            <span className="status-item mono text-warn hide-md" title="Active browser-local price alerts">
              <Bell size={10} />
              <span>{activeAlertCount} active</span>
            </span>
          </>
        )}

        <span className="status-sep hide-xl" />
        <span className="status-item mono text-muted hide-xl">{activeSymbolDisplay}</span>
      </div>

      <div className="footer-right">
        <UtcClock />
        <span className="status-sep hide-sm" />
        <a
          href="https://charts.mymn.me"
          target="_blank"
          rel="noopener noreferrer"
          className="credit-link hide-md"
        >
          charts.mymn.me
        </a>
        <span className="footer-sep hide-md">·</span>
        <span className="hide-sm">
          Made by{' '}
          <a href="https://github.com/ezmanan" target="_blank" rel="noopener noreferrer" className="credit-link">
            ezmanan
          </a>
        </span>
        <span className="footer-sep hide-sm">·</span>
        <a href="https://github.com/ezmanan/tickpane" target="_blank" rel="noopener noreferrer" className="credit-link">
          GitHub
        </a>
      </div>
    </footer>
  );
});
