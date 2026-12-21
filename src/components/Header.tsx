import React, { useSyncExternalStore } from 'react';
import {
  Activity,
  Keyboard,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Moon,
  PanelBottom,
  PanelRight,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { computeUnrealizedPnl, demoTradeStore } from '../store/demoTradeStore';
import { marketStore } from '../store/marketStore';
import { telemetryStore } from '../store/telemetryStore';
import type { MarketSymbol, ThemeMode } from '../types/market';

export type WorkspaceView = 'chart' | 'markets';

interface HeaderProps {
  activeSymbol: MarketSymbol;
  view: WorkspaceView;
  theme: ThemeMode;
  protectDrawings: boolean;
  sidePanelOpen: boolean;
  bottomPanelOpen: boolean;
  isFullscreen: boolean;
  onChangeView: (view: WorkspaceView) => void;
  onOpenSearch: () => void;
  onToggleTheme: () => void;
  onToggleProtect: () => void;
  onToggleSidePanel: () => void;
  onToggleBottomPanel: () => void;
  onToggleFullscreen: () => void;
  onOpenDemoTrade: () => void;
  onOpenSettings: () => void;
  onOpenShortcuts: () => void;
}

const DemoEquityBadge: React.FC<{ onClick: () => void }> = React.memo(({ onClick }) => {
  const acct = useSyncExternalStore(demoTradeStore.subscribe, demoTradeStore.getSnapshot);
  useSyncExternalStore(marketStore.subscribeAllQuotes, marketStore.getQuotesRevision);
  if (!acct.enabled) return null;

  let uPnl = 0;
  let margin = 0;
  for (const p of acct.positions) {
    const q = marketStore.getQuote(p.tvSymbol);
    uPnl += computeUnrealizedPnl(p, q?.price ?? p.entryPrice);
    margin += p.margin;
  }
  const reserved = acct.orders.reduce((a, o) => a + o.reservedMargin, 0);
  const eq = acct.cashBalance + reserved + margin + uPnl;

  return (
    <button
      type="button"
      className="conn-badge demo-hdr-badge hide-md"
      onClick={onClick}
      title={`Demo / Paper Trading Equity (${acct.positions.length} open pos). Click to open Trade ticket.`}
    >
      <span className="demo-hdr-tag">DEMO</span>
      <span className="mono">
        ${eq.toLocaleString('en-US', { maximumFractionDigits: 0 })}
      </span>
    </button>
  );
});

const ConnectionBadge: React.FC = () => {
  const state = useSyncExternalStore(
    telemetryStore.subscribe,
    () => telemetryStore.getSnapshot().connectionState,
  );
  const detail = useSyncExternalStore(
    telemetryStore.subscribe,
    () => telemetryStore.getSnapshot().connectionDetail,
  );
  const pollCount = useSyncExternalStore(
    telemetryStore.subscribe,
    () => telemetryStore.getSnapshot().pollTickCount,
  );

  const labelMap: Record<typeof state, string> = {
    connecting: 'CONNECTING',
    'live-ws': 'LIVE WS',
    'live-rest': 'REST 5S',
    reconnecting: 'RECONNECTING',
    'rate-limited': 'RATE LIMIT',
    offline: 'OFFLINE',
    error: 'FEED ERROR',
  };

  const clsMap: Record<typeof state, string> = {
    connecting: 'status-warn',
    'live-ws': 'status-live',
    'live-rest': 'status-live',
    reconnecting: 'status-warn',
    'rate-limited': 'status-warn',
    offline: 'status-down',
    error: 'status-down',
  };

  return (
    <div className={`conn-badge ${clsMap[state]}`} title={`${detail} · Polls: ${pollCount}`}>
      <span className="conn-dot" />
      <span className="conn-text mono">{labelMap[state]}</span>
    </div>
  );
};

export const Header: React.FC<HeaderProps> = ({
  activeSymbol,
  view,
  theme,
  protectDrawings,
  sidePanelOpen,
  bottomPanelOpen,
  isFullscreen,
  onChangeView,
  onOpenSearch,
  onToggleTheme,
  onToggleProtect,
  onToggleSidePanel,
  onToggleBottomPanel,
  onToggleFullscreen,
  onOpenDemoTrade,
  onOpenSettings,
  onOpenShortcuts,
}) => {
  return (
    <header className="terminal-header">
      <div className="header-left">
        <button
          type="button"
          className="brand"
          onClick={() => onChangeView('chart')}
          title="TickPane — Institutional Trading Terminal"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" className="brand-mark">
            <rect x="1.5" y="1.5" width="21" height="21" rx="3" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.5" />
            <path d="M6 16.5L10.5 7.5L13.5 13L15.8 9.2L18.5 16.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" strokeLinejoin="miter" />
            <line x1="6" y1="18.8" x2="18.5" y2="18.8" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.55" />
          </svg>
          <span className="brand-name">
            TICK<span className="brand-sub">PANE</span>
          </span>
        </button>

        <div className="header-divider" />

        <nav className="view-tabs" aria-label="Workspace views">
          <button
            type="button"
            className={`view-tab ${view === 'chart' ? 'active' : ''}`}
            onClick={() => onChangeView('chart')}
            title="Trading Terminal (Alt+M)"
            aria-label="Chart view"
          >
            <Activity size={13} />
            <span className="view-tab-label">Terminal</span>
          </button>
          <button
            type="button"
            className={`view-tab ${view === 'markets' ? 'active' : ''}`}
            onClick={() => onChangeView('markets')}
            title="Markets Overview Scanner (Alt+M)"
            aria-label="Markets overview"
          >
            <LayoutGrid size={13} />
            <span className="view-tab-label">Markets</span>
          </button>
        </nav>

        <button
          type="button"
          className="symbol-search-trigger"
          onClick={onOpenSearch}
          title="Search 148 instruments or custom tickers (Ctrl+K or /)"
        >
          <Search size={12} className="text-muted" />
          <span className="trigger-sym">{activeSymbol.display}</span>
          <span className="trigger-ex hide-sm">{activeSymbol.exchange}</span>
          <kbd className="trigger-kbd hide-md">Ctrl K</kbd>
        </button>
      </div>

      <div className="header-right">
        <DemoEquityBadge onClick={onOpenDemoTrade} />
        <ConnectionBadge />

        <div className="header-divider hide-sm" />

        <button
          type="button"
          className={`icon-btn ${protectDrawings ? 'active-accent' : ''}`}
          onClick={onToggleProtect}
          title={
            protectDrawings
              ? 'Protect Drawings: ON — warns before reload (Alt+P)'
              : 'Protect Drawings: OFF — click to confirm before chart reloads (Alt+P)'
          }
          aria-pressed={protectDrawings}
          aria-label="Toggle Protect Drawings"
        >
          {protectDrawings ? <ShieldCheck size={14} /> : <Shield size={14} />}
        </button>

        {view === 'chart' && (
          <>
            <button
              type="button"
              className={`icon-btn ${bottomPanelOpen ? 'active-subtle' : ''}`}
              onClick={onToggleBottomPanel}
              title="Toggle analytics workspace (Alt+B)"
              aria-label="Toggle bottom analytics panel"
            >
              <PanelBottom size={14} />
            </button>
            <button
              type="button"
              className={`icon-btn ${sidePanelOpen ? 'active-subtle' : ''}`}
              onClick={onToggleSidePanel}
              title="Toggle watchlist monitor (Alt+W)"
              aria-label="Toggle right watchlist panel"
            >
              <PanelRight size={14} />
            </button>
          </>
        )}

        <button
          type="button"
          className="icon-btn hide-md"
          onClick={onToggleFullscreen}
          title={isFullscreen ? 'Exit fullscreen (Alt+F)' : 'Fullscreen terminal (Alt+F)'}
          aria-label="Toggle fullscreen"
        >
          {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        </button>

        <button
          type="button"
          className="icon-btn hide-sm"
          onClick={onOpenShortcuts}
          title="Keyboard shortcuts (?)"
          aria-label="Keyboard shortcuts"
        >
          <Keyboard size={14} />
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme (Alt+T)`}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onOpenSettings}
          title="Terminal & chart settings"
          aria-label="Settings"
        >
          <Settings size={14} />
        </button>
      </div>
    </header>
  );
};
