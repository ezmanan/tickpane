import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { BottomPanel } from './components/BottomPanel';
import { ConfirmReloadModal } from './components/ConfirmReloadModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header, type WorkspaceView } from './components/Header';
import { MarketsOverview } from './components/MarketsOverview';
import { SettingsModal } from './components/SettingsModal';
import { SymbolSearchModal } from './components/SymbolSearchModal';
import { WatchlistPanel } from './components/WatchlistPanel';
import { parseCustomSymbol } from './config/symbols';
import { marketDataService } from './services/marketDataService';
import { preferencesStore } from './store/preferencesStore';
import type {
  ChartStyleValue,
  LevelKind,
  MarketSymbol,
  PendingReloadAction,
  StudyId,
  ThemeMode,
  TimeframeValue,
  UserPreferences,
} from './types/market';

// Lazy-load the ChartWorkspace chunk AND TradingView tv.js only when user opens the Chart view
const LazyChartWorkspace = React.lazy(() => import('./components/chart/ChartWorkspace'));

function getInitialView(): WorkspaceView {
  if (typeof window !== 'undefined' && window.location.hash === '#/markets') {
    return 'markets';
  }
  return 'chart';
}

export const App: React.FC = () => {
  const prefs = useSyncExternalStore(preferencesStore.subscribe, preferencesStore.getSnapshot);
  const [view, setView] = useState<WorkspaceView>(getInitialView);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [reloadReason, setReloadReason] = useState('Initial chart mount');
  const [pendingAction, setPendingAction] = useState<PendingReloadAction | null>(null);
  const pendingCallbackRef = useRef<(() => void) | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const allSymbols = useMemo(
    () => preferencesStore.getAllSymbols(),
    [prefs.customSymbols],
  );

  const activeSymbol: MarketSymbol = useMemo(() => {
    const found = allSymbols.find((s) => s.tvSymbol === prefs.activeSymbol);
    if (found) return found;
    return parseCustomSymbol(prefs.activeSymbol) ?? allSymbols[0];
  }, [allSymbols, prefs.activeSymbol]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', prefs.theme);
  }, [prefs.theme]);

  useEffect(() => {
    marketDataService.start();
    return () => {
      marketDataService.stop();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Auto-collapse right drawer when entering compact mobile viewports so chart stays unobstructed
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 820px)');
    if (mq.matches && preferencesStore.getSnapshot().sidePanelOpen) {
      preferencesStore.patch({ sidePanelOpen: false });
    }
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches && preferencesStore.getSnapshot().sidePanelOpen) {
        preferencesStore.patch({ sidePanelOpen: false });
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const handleChangeView = useCallback((next: WorkspaceView) => {
    setView(next);
    window.history.replaceState(null, '', next === 'markets' ? '#/markets' : '#/chart');
  }, []);

  const runProtected = useCallback(
    (action: PendingReloadAction, execute: () => void) => {
      if (prefs.protectDrawings && view === 'chart') {
        pendingCallbackRef.current = execute;
        setPendingAction(action);
        return;
      }
      execute();
    },
    [prefs.protectDrawings, view],
  );

  const handleConfirmPending = useCallback(() => {
    const fn = pendingCallbackRef.current;
    pendingCallbackRef.current = null;
    setPendingAction(null);
    fn?.();
  }, []);

  const handleCancelPending = useCallback(() => {
    pendingCallbackRef.current = null;
    setPendingAction(null);
  }, []);

  const handleSelectSymbol = useCallback(
    (symbol: MarketSymbol) => {
      if (symbol.tvSymbol === prefs.activeSymbol && view === 'chart') return;
      if (symbol.custom) {
        preferencesStore.addToWatchlist(symbol);
      }
      runProtected({ type: 'symbol', value: symbol.display }, () => {
        setReloadReason(`Symbol changed → ${symbol.tvSymbol}`);
        preferencesStore.setActiveSymbol(symbol.tvSymbol);
        handleChangeView('chart');
      });
    },
    [prefs.activeSymbol, view, runProtected, handleChangeView],
  );

  const handleRequestInterval = useCallback(
    (interval: TimeframeValue) => {
      if (interval === prefs.interval) return;
      runProtected({ type: 'interval', value: interval }, () => {
        setReloadReason(`Timeframe changed → ${interval}`);
        preferencesStore.setInterval(interval);
      });
    },
    [prefs.interval, runProtected],
  );

  const handleRequestChartStyle = useCallback(
    (chartStyle: ChartStyleValue) => {
      if (chartStyle === prefs.chartStyle) return;
      runProtected({ type: 'chartStyle', value: chartStyle }, () => {
        setReloadReason(`Chart type changed → style ${chartStyle}`);
        preferencesStore.setChartStyle(chartStyle);
      });
    },
    [prefs.chartStyle, runProtected],
  );

  const handleRequestToggleStudy = useCallback(
    (study: StudyId) => {
      const next = prefs.studies.includes(study)
        ? prefs.studies.filter((s) => s !== study)
        : [...prefs.studies, study];
      runProtected({ type: 'studies', value: next }, () => {
        setReloadReason(`Study toggled → ${study}`);
        preferencesStore.toggleStudy(study);
      });
    },
    [prefs.studies, runProtected],
  );

  const handleToggleTheme = useCallback(() => {
    const next: ThemeMode = prefs.theme === 'dark' ? 'light' : 'dark';
    runProtected({ type: 'theme', value: next }, () => {
      setReloadReason(`Theme changed → ${next}`);
      preferencesStore.setTheme(next);
    });
  }, [prefs.theme, runProtected]);

  const handleToggleSideToolbar = useCallback(() => {
    const next = !prefs.hideSideToolbar;
    runProtected({ type: 'settings', label: next ? 'hide drawing toolbar' : 'show drawing toolbar' }, () => {
      setReloadReason('Drawing toolbar toggled');
      preferencesStore.patch({ hideSideToolbar: next });
    });
  }, [prefs.hideSideToolbar, runProtected]);

  const handleRequestManualReload = useCallback(() => {
    runProtected({ type: 'manual' }, () => {
      setReloadReason('Manual refresh requested');
      setReloadNonce((n) => n + 1);
    });
  }, [runProtected]);

  const handleUpdateSettings = useCallback(
    (partial: Partial<UserPreferences>, affectsWidget: boolean, label?: string) => {
      if (!affectsWidget) {
        preferencesStore.patch(partial);
        return;
      }
      runProtected({ type: 'settings', label: label ?? 'chart setting' }, () => {
        setReloadReason(`Settings updated (${label ?? 'chart'})`);
        preferencesStore.patch(partial);
      });
    },
    [runProtected],
  );

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (rootRef.current?.requestFullscreen) {
        await rootRef.current.requestFullscreen();
      }
    } catch {
      // Fullscreen may be blocked by browser policy
    }
  }, []);

  const handleAddLevel = useCallback(
    (tvSymbol: string, price: number, kind: LevelKind, label: string) => {
      preferencesStore.addSavedLevel(tvSymbol, price, kind, label);
    },
    [],
  );

  const handleRemoveLevel = useCallback((id: string) => {
    preferencesStore.removeSavedLevel(id);
  }, []);

  const handleToggleFavorite = useCallback((tvSymbol: string) => {
    preferencesStore.toggleFavorite(tvSymbol);
  }, []);

  const handleAddToWatchlist = useCallback((symbol: MarketSymbol) => {
    preferencesStore.addToWatchlist(symbol);
  }, []);

  const handleRemoveFromWatchlist = useCallback((tvSymbol: string) => {
    preferencesStore.removeFromWatchlist(tvSymbol);
  }, []);

  const handleResetAll = useCallback(() => {
    preferencesStore.resetAll();
    setReloadReason('Preferences reset');
    setReloadNonce((n) => n + 1);
  }, []);

  return (
    <div ref={rootRef} className="terminal-shell">
      <Header
        activeSymbol={activeSymbol}
        view={view}
        theme={prefs.theme}
        protectDrawings={prefs.protectDrawings}
        sidePanelOpen={prefs.sidePanelOpen}
        bottomPanelOpen={prefs.bottomPanelOpen}
        onChangeView={handleChangeView}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleTheme={handleToggleTheme}
        onToggleProtect={() => preferencesStore.patch({ protectDrawings: !prefs.protectDrawings })}
        onToggleSidePanel={() => preferencesStore.patch({ sidePanelOpen: !prefs.sidePanelOpen })}
        onToggleBottomPanel={() => preferencesStore.patch({ bottomPanelOpen: !prefs.bottomPanelOpen })}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {view === 'markets' ? (
        <ErrorBoundary title="Markets Overview Error">
          <MarketsOverview
            symbols={allSymbols}
            favorites={prefs.favorites}
            onToggleFavorite={handleToggleFavorite}
            onOpenChart={handleSelectSymbol}
          />
        </ErrorBoundary>
      ) : (
        <div className="terminal-body">
          <div className="terminal-main">
            <ErrorBoundary title="Chart Workspace Error" onReset={handleRequestManualReload}>
              <Suspense
                fallback={
                  <div className="chart-suspense-fallback">
                    <div className="spinner" />
                    <span>Initializing chart interface…</span>
                  </div>
                }
              >
                <LazyChartWorkspace
                  activeSymbol={activeSymbol}
                  interval={prefs.interval}
                  theme={prefs.theme}
                  chartStyle={prefs.chartStyle}
                  timezone={prefs.timezone}
                  studies={prefs.studies}
                  hideSideToolbar={prefs.hideSideToolbar}
                  hideTopToolbar={prefs.hideTopToolbar}
                  protectDrawings={prefs.protectDrawings}
                  reloadNonce={reloadNonce}
                  reloadReason={reloadReason}
                  isFullscreen={isFullscreen}
                  onRequestInterval={handleRequestInterval}
                  onRequestChartStyle={handleRequestChartStyle}
                  onRequestToggleStudy={handleRequestToggleStudy}
                  onToggleSideToolbar={handleToggleSideToolbar}
                  onRequestManualReload={handleRequestManualReload}
                  onToggleFullscreen={handleToggleFullscreen}
                  onOpenSymbolSearch={() => setSearchOpen(true)}
                />
              </Suspense>
            </ErrorBoundary>

            {prefs.bottomPanelOpen && (
              <BottomPanel
                activeSymbol={activeSymbol}
                interval={prefs.interval}
                height={prefs.bottomPanelHeight}
                onChangeHeight={(h) => preferencesStore.patch({ bottomPanelHeight: h })}
                onClose={() => preferencesStore.patch({ bottomPanelOpen: false })}
                onRequestWidgetReload={handleRequestManualReload}
              />
            )}
          </div>

          {prefs.sidePanelOpen && (
            <WatchlistPanel
              symbols={allSymbols}
              watchlist={prefs.watchlist}
              favorites={prefs.favorites}
              activeSymbol={activeSymbol}
              savedLevels={prefs.savedLevels}
              onSelectSymbol={handleSelectSymbol}
              onToggleFavorite={handleToggleFavorite}
              onRemoveFromWatchlist={handleRemoveFromWatchlist}
              onOpenSearch={() => setSearchOpen(true)}
              onAddLevel={handleAddLevel}
              onRemoveLevel={handleRemoveLevel}
              onCloseMobile={() => preferencesStore.patch({ sidePanelOpen: false })}
            />
          )}
        </div>
      )}

      <SymbolSearchModal
        open={searchOpen}
        symbols={allSymbols}
        activeSymbol={activeSymbol.tvSymbol}
        watchlist={prefs.watchlist}
        favorites={prefs.favorites}
        onClose={() => setSearchOpen(false)}
        onSelect={handleSelectSymbol}
        onAddToWatchlist={handleAddToWatchlist}
        onToggleFavorite={handleToggleFavorite}
      />

      <SettingsModal
        open={settingsOpen}
        prefs={prefs}
        onClose={() => setSettingsOpen(false)}
        onUpdatePrefs={handleUpdateSettings}
        onResetAll={handleResetAll}
      />

      <ConfirmReloadModal
        action={pendingAction}
        onCancel={handleCancelPending}
        onConfirm={handleConfirmPending}
      />
    </div>
  );
};

export default App;
