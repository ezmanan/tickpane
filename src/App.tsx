import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AlertToasts } from './components/AlertToasts';
import { BottomPanel } from './components/BottomPanel';
import { ConfirmReloadModal } from './components/ConfirmReloadModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header, type WorkspaceView } from './components/Header';
import { MarketsOverview } from './components/MarketsOverview';
import { SettingsModal } from './components/SettingsModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { StatusBar } from './components/StatusBar';
import { SymbolSearchModal } from './components/SymbolSearchModal';
import { WatchlistPanel, type SidePanelTab } from './components/WatchlistPanel';
import { TIMEFRAMES } from './config/chartConfig';
import { parseCustomSymbol } from './config/symbols';
import { demoTradeService } from './services/demoTradeService';
import { marketDataService } from './services/marketDataService';
import { priceAlertService } from './services/priceAlertService';
import { preferencesStore } from './store/preferencesStore';
import type {
  AlertCondition,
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

const VALID_TF_SET = new Set<string>(TIMEFRAMES.map((t) => t.value));

function parseHashRoute(): { view: WorkspaceView; symbol?: string; tf?: TimeframeValue } {
  if (typeof window === 'undefined') return { view: 'chart' };
  const raw = window.location.hash || '';
  const [pathPart, queryPart] = raw.split('?', 2);
  const view: WorkspaceView = pathPart === '#/markets' ? 'markets' : 'chart';
  if (!queryPart) return { view };
  const params = new URLSearchParams(queryPart);
  const sym = params.get('symbol')?.trim().toUpperCase() || undefined;
  const tfRaw = params.get('tf')?.trim();
  const tf = tfRaw && VALID_TF_SET.has(tfRaw) ? (tfRaw as TimeframeValue) : undefined;
  return { view, symbol: sym, tf };
}

function getInitialView(): WorkspaceView {
  return parseHashRoute().view;
}

export const App: React.FC = () => {
  const prefs = useSyncExternalStore(preferencesStore.subscribe, preferencesStore.getSnapshot);
  const [view, setView] = useState<WorkspaceView>(getInitialView);
  const [searchOpen, setSearchOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [sideTabRequest, setSideTabRequest] = useState<{ tab: SidePanelTab; nonce: number } | null>(null);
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
    priceAlertService.start();
    demoTradeService.start();
    return () => {
      demoTradeService.stop();
      priceAlertService.stop();
      marketDataService.stop();
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const applyRouteFromHash = () => {
      const route = parseHashRoute();
      setView(route.view);
      if (route.symbol) {
        const existing = preferencesStore.findSymbol(route.symbol);
        const parsed = existing ?? parseCustomSymbol(route.symbol);
        if (parsed) {
          if (parsed.custom) preferencesStore.addToWatchlist(parsed);
          if (parsed.tvSymbol !== preferencesStore.getSnapshot().activeSymbol) {
            setReloadReason(`URL symbol → ${parsed.tvSymbol}`);
            preferencesStore.setActiveSymbol(parsed.tvSymbol);
          }
        }
      }
      if (route.tf && route.tf !== preferencesStore.getSnapshot().interval) {
        setReloadReason(`URL timeframe → ${route.tf}`);
        preferencesStore.setInterval(route.tf);
      }
    };
    applyRouteFromHash();
    window.addEventListener('hashchange', applyRouteFromHash);
    window.addEventListener('popstate', applyRouteFromHash);
    return () => {
      window.removeEventListener('hashchange', applyRouteFromHash);
      window.removeEventListener('popstate', applyRouteFromHash);
    };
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

  const handleSelectRawSymbol = useCallback(
    (rawSymbol: string) => {
      const cleaned = rawSymbol.trim().toUpperCase();
      if (!cleaned) return;
      const existing = allSymbols.find(
        (s) => s.binanceSymbol === cleaned || s.tvSymbol === cleaned || s.display.replace('/', '') === cleaned,
      );
      if (existing) {
        handleSelectSymbol(existing);
        return;
      }
      const parsed = parseCustomSymbol(cleaned === 'XAUUSD' ? 'TVC:GOLD' : cleaned);
      if (parsed) handleSelectSymbol(parsed);
    },
    [allSymbols, handleSelectSymbol],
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

  const handleRequestSetStudies = useCallback(
    (next: StudyId[], label: string) => {
      runProtected({ type: 'studies', value: next }, () => {
        setReloadReason(`Studies preset → ${label}`);
        preferencesStore.setStudies(next);
      });
    },
    [runProtected],
  );

  const handleToggleWatchlist = useCallback((symbol: MarketSymbol) => {
    const exists = preferencesStore.getSnapshot().watchlist.includes(symbol.tvSymbol);
    if (exists) {
      preferencesStore.removeFromWatchlist(symbol.tvSymbol);
    } else {
      preferencesStore.addToWatchlist(symbol);
    }
  }, []);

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

  const handleToggleTopToolbar = useCallback(() => {
    const next = !prefs.hideTopToolbar;
    runProtected({ type: 'settings', label: next ? 'hide TradingView top toolbar' : 'show TradingView top toolbar' }, () => {
      setReloadReason('TV top toolbar toggled');
      preferencesStore.patch({ hideTopToolbar: next });
    });
  }, [prefs.hideTopToolbar, runProtected]);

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

  const handleOpenDemoTrade = useCallback(() => {
    if (view !== 'chart') {
      handleChangeView('chart');
    }
    if (!preferencesStore.getSnapshot().sidePanelOpen) {
      preferencesStore.patch({ sidePanelOpen: true });
    }
    setSideTabRequest((prev) => ({ tab: 'trade', nonce: (prev?.nonce ?? 0) + 1 }));
  }, [view, handleChangeView]);

  const handleAddLevel = useCallback(
    (tvSymbol: string, price: number, kind: LevelKind, label: string) => {
      preferencesStore.addSavedLevel(tvSymbol, price, kind, label);
    },
    [],
  );

  const handleRemoveLevel = useCallback((id: string) => {
    preferencesStore.removeSavedLevel(id);
  }, []);

  const handleAddAlert = useCallback(
    (tvSymbol: string, condition: AlertCondition, targetPrice: number, note: string) => {
      preferencesStore.addPriceAlert(tvSymbol, condition, targetPrice, note);
      priceAlertService.evaluate();
    },
    [],
  );

  const handleRearmAlert = useCallback((id: string) => {
    preferencesStore.rearmPriceAlert(id);
  }, []);

  const handleRemoveAlert = useCallback((id: string) => {
    preferencesStore.removePriceAlert(id);
    priceAlertService.dismissToast(id);
  }, []);

  const handleClearTriggeredAlerts = useCallback(() => {
    preferencesStore.clearTriggeredAlerts();
  }, []);

  const activeAlertCount = useMemo(
    () => prefs.priceAlerts.filter((a) => a.active).length,
    [prefs.priceAlerts],
  );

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

  // Global keyboard shortcuts (paused inside inputs/modals except Ctrl+K and Esc)
  useEffect(() => {
    const tfKeyMap: Record<string, TimeframeValue> = {
      '1': '1',
      '2': '5',
      '3': '15',
      '4': '30',
      '5': '60',
      '6': '120',
      '7': '240',
      '8': 'D',
      '9': 'W',
      '0': 'M',
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();

      if ((e.ctrlKey || e.metaKey) && key === 'k') {
        e.preventDefault();
        setSettingsOpen(false);
        setShortcutsOpen(false);
        setSearchOpen(true);
        return;
      }

      if (e.key === 'Escape' && !searchOpen && !settingsOpen && !shortcutsOpen && !pendingAction) {
        if (window.matchMedia('(max-width: 820px)').matches && preferencesStore.getSnapshot().sidePanelOpen) {
          preferencesStore.patch({ sidePanelOpen: false });
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isEditable || searchOpen || settingsOpen || shortcutsOpen || pendingAction) {
        return;
      }

      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        if (key === 'w') {
          e.preventDefault();
          const cur = preferencesStore.getSnapshot().sidePanelOpen;
          preferencesStore.patch({ sidePanelOpen: !cur });
        } else if (key === 'b') {
          e.preventDefault();
          const cur = preferencesStore.getSnapshot().bottomPanelOpen;
          preferencesStore.patch({ bottomPanelOpen: !cur });
        } else if (key === 't') {
          e.preventDefault();
          handleToggleTheme();
        } else if (key === 'p') {
          e.preventDefault();
          const cur = preferencesStore.getSnapshot().protectDrawings;
          preferencesStore.patch({ protectDrawings: !cur });
        } else if (key === 'm') {
          e.preventDefault();
          handleChangeView(view === 'chart' ? 'markets' : 'chart');
        } else if (key === 'f') {
          e.preventDefault();
          void handleToggleFullscreen();
        }
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        if (e.key === '/') {
          e.preventDefault();
          setSearchOpen(true);
        } else if (e.key === '?') {
          e.preventDefault();
          setShortcutsOpen(true);
        } else if (view === 'chart' && tfKeyMap[e.key]) {
          e.preventDefault();
          handleRequestInterval(tfKeyMap[e.key]);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    searchOpen,
    settingsOpen,
    shortcutsOpen,
    pendingAction,
    view,
    handleToggleTheme,
    handleChangeView,
    handleToggleFullscreen,
    handleRequestInterval,
  ]);

  return (
    <div ref={rootRef} className="terminal-shell">
      <Header
        activeSymbol={activeSymbol}
        view={view}
        theme={prefs.theme}
        protectDrawings={prefs.protectDrawings}
        sidePanelOpen={prefs.sidePanelOpen}
        bottomPanelOpen={prefs.bottomPanelOpen}
        isFullscreen={isFullscreen}
        onChangeView={handleChangeView}
        onOpenSearch={() => setSearchOpen(true)}
        onToggleTheme={handleToggleTheme}
        onToggleProtect={() => preferencesStore.patch({ protectDrawings: !prefs.protectDrawings })}
        onToggleSidePanel={() => preferencesStore.patch({ sidePanelOpen: !prefs.sidePanelOpen })}
        onToggleBottomPanel={() => preferencesStore.patch({ bottomPanelOpen: !prefs.bottomPanelOpen })}
        onToggleFullscreen={handleToggleFullscreen}
        onOpenDemoTrade={handleOpenDemoTrade}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />

      {view === 'markets' ? (
        <ErrorBoundary title="Markets Overview Error">
          <MarketsOverview
            symbols={allSymbols}
            watchlist={prefs.watchlist}
            favorites={prefs.favorites}
            onToggleFavorite={handleToggleFavorite}
            onToggleWatchlist={handleToggleWatchlist}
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
                  onRequestSetStudies={handleRequestSetStudies}
                  onToggleSideToolbar={handleToggleSideToolbar}
                  onToggleTopToolbar={handleToggleTopToolbar}
                  onRequestManualReload={handleRequestManualReload}
                  onToggleFullscreen={handleToggleFullscreen}
                  onOpenSymbolSearch={() => setSearchOpen(true)}
                  onOpenSettings={() => setSettingsOpen(true)}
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
                onSelectRawSymbol={handleSelectRawSymbol}
              />
            )}
          </div>

          {prefs.sidePanelOpen && (
            <>
              <div
                className="side-backdrop"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  preferencesStore.patch({ sidePanelOpen: false });
                }}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                aria-hidden="true"
              />
              <WatchlistPanel
                symbols={allSymbols}
                watchlist={prefs.watchlist}
                favorites={prefs.favorites}
                activeSymbol={activeSymbol}
                savedLevels={prefs.savedLevels}
                priceAlerts={prefs.priceAlerts}
                width={prefs.sidePanelWidth}
                showVolume={prefs.watchlistShowVol}
                requestedTab={sideTabRequest}
                onChangeWidth={(w) => preferencesStore.patch({ sidePanelWidth: w })}
                onToggleShowVolume={() => preferencesStore.patch({ watchlistShowVol: !prefs.watchlistShowVol })}
                onSelectSymbol={handleSelectSymbol}
                onToggleFavorite={handleToggleFavorite}
                onRemoveFromWatchlist={handleRemoveFromWatchlist}
                onOpenSearch={() => setSearchOpen(true)}
                onAddLevel={handleAddLevel}
                onRemoveLevel={handleRemoveLevel}
                onAddAlert={handleAddAlert}
                onRearmAlert={handleRearmAlert}
                onRemoveAlert={handleRemoveAlert}
                onClearTriggeredAlerts={handleClearTriggeredAlerts}
                onCloseMobile={() => preferencesStore.patch({ sidePanelOpen: false })}
              />
            </>
          )}
        </div>
      )}

      <SymbolSearchModal
        open={searchOpen}
        symbols={allSymbols}
        activeSymbol={activeSymbol.tvSymbol}
        watchlist={prefs.watchlist}
        favorites={prefs.favorites}
        recentSymbols={prefs.recentSymbols}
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

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

      <ConfirmReloadModal
        action={pendingAction}
        onCancel={handleCancelPending}
        onConfirm={handleConfirmPending}
      />

      <AlertToasts onOpenSymbol={handleSelectRawSymbol} />

      <StatusBar
        activeAlertCount={activeAlertCount}
        activeSymbolDisplay={activeSymbol.display}
      />
    </div>
  );
};

export default App;
