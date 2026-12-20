import React, { useSyncExternalStore } from 'react';
import {
  Activity,
  Keyboard,
  LayoutList,
  Moon,
  PanelBottom,
  PanelRight,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sun,
} from 'lucide-react';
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
  onChangeView: (view: WorkspaceView) => void;
  onOpenSearch: () => void;
  onToggleTheme: () => void;
  onToggleProtect: () => void;
  onToggleSidePanel: () => void;
  onToggleBottomPanel: () => void;
  onOpenSettings: () => void;
  onOpenShortcuts: () => void;
}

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
    'rate-limited': 'RATE LIMITED',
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
      <span className="conn-text">{labelMap[state]}</span>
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
  onChangeView,
  onOpenSearch,
  onToggleTheme,
  onToggleProtect,
  onToggleSidePanel,
  onToggleBottomPanel,
  onOpenSettings,
  onOpenShortcuts,
}) => {
  return (
    <header className="terminal-header">
      <div className="header-left">
        <div className="brand" title="ApexTerm Institutional Charting Terminal">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" className="brand-mark">
            <rect x="2" y="2" width="20" height="20" rx="3" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.6" />
            <path d="M6.5 16L10 11.5L13 13.5L17.5 7.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
            <circle cx="17.5" cy="7.5" r="1.7" fill="currentColor" />
          </svg>
          <span className="brand-name">APEX<span className="brand-sub">TERM</span></span>
        </div>

        <div className="header-divider" />

        <nav className="view-tabs" aria-label="Workspace views">
          <button
            type="button"
            className={`view-tab ${view === 'chart' ? 'active' : ''}`}
            onClick={() => onChangeView('chart')}
            title="Chart view"
            aria-label="Chart view"
          >
            <Activity size={13} />
            <span className="view-tab-label">Chart</span>
          </button>
          <button
            type="button"
            className={`view-tab ${view === 'markets' ? 'active' : ''}`}
            onClick={() => onChangeView('markets')}
            title="Markets overview"
            aria-label="Markets overview"
          >
            <LayoutList size={13} />
            <span className="view-tab-label">Markets</span>
          </button>
        </nav>

        <button
          type="button"
          className="symbol-search-trigger"
          onClick={onOpenSearch}
          title="Search symbols (Ctrl+K)"
        >
          <Search size={13} />
          <span className="trigger-sym">{activeSymbol.display}</span>
          <span className="trigger-ex hide-sm">{activeSymbol.exchange}</span>
          <kbd className="trigger-kbd hide-md">Ctrl K</kbd>
        </button>
      </div>

      <div className="header-right">
        <ConnectionBadge />

        <button
          type="button"
          className={`icon-btn ${protectDrawings ? 'active-accent' : ''}`}
          onClick={onToggleProtect}
          title={
            protectDrawings
              ? 'Protect Drawings: ON — warns before reload (Alt+P)'
              : 'Protect Drawings: OFF — warn before widget reloads (Alt+P)'
          }
          aria-pressed={protectDrawings}
        >
          {protectDrawings ? <ShieldCheck size={15} /> : <Shield size={15} />}
        </button>

        {view === 'chart' && (
          <>
            <button
              type="button"
              className={`icon-btn ${bottomPanelOpen ? 'active-subtle' : ''}`}
              onClick={onToggleBottomPanel}
              title="Toggle bottom analytics panel (Alt+B)"
            >
              <PanelBottom size={15} />
            </button>
            <button
              type="button"
              className={`icon-btn ${sidePanelOpen ? 'active-subtle' : ''}`}
              onClick={onToggleSidePanel}
              title="Toggle right watchlist panel (Alt+W)"
            >
              <PanelRight size={15} />
            </button>
          </>
        )}

        <button
          type="button"
          className="icon-btn hide-sm"
          onClick={onOpenShortcuts}
          title="Keyboard shortcuts (?)"
          aria-label="Keyboard shortcuts"
        >
          <Keyboard size={15} />
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onToggleTheme}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme (Alt+T)`}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <button
          type="button"
          className="icon-btn"
          onClick={onOpenSettings}
          title="Terminal settings"
          aria-label="Settings"
        >
          <Settings size={15} />
        </button>
      </div>
    </header>
  );
};
