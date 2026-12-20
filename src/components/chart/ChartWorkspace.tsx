import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart2,
  Check,
  ChevronDown,
  Maximize2,
  Minimize2,
  PenTool,
  RefreshCw,
  Share2,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { CHART_STYLES, STUDIES, TIMEFRAMES, TIMEFRAME_MAP } from '../../config/chartConfig';
import { ASSET_CLASS_LABELS } from '../../config/symbols';
import { resetSimulatedBlock } from '../../services/tvScriptLoader';
import { marketStore } from '../../store/marketStore';
import { telemetryStore } from '../../store/telemetryStore';
import type {
  ChartStyleValue,
  MarketSymbol,
  StudyId,
  ThemeMode,
  TimeframeValue,
} from '../../types/market';
import {
  formatAge,
  formatCompactVolume,
  formatPercent,
  formatPrice,
  formatSignedPrice,
} from '../../utils/format';
import { ErrorBoundary } from '../ErrorBoundary';
import { FallbackKlineChart } from './FallbackKlineChart';
import { TradingViewChart } from './TradingViewChart';

export interface ChartWorkspaceProps {
  activeSymbol: MarketSymbol;
  interval: TimeframeValue;
  theme: ThemeMode;
  chartStyle: ChartStyleValue;
  timezone: string;
  studies: StudyId[];
  hideSideToolbar: boolean;
  hideTopToolbar: boolean;
  protectDrawings: boolean;
  reloadNonce: number;
  reloadReason: string;
  isFullscreen: boolean;
  onRequestInterval: (interval: TimeframeValue) => void;
  onRequestChartStyle: (style: ChartStyleValue) => void;
  onRequestToggleStudy: (study: StudyId) => void;
  onRequestSetStudies: (studies: StudyId[], label: string) => void;
  onToggleSideToolbar: () => void;
  onRequestManualReload: () => void;
  onToggleFullscreen: () => void;
  onOpenSymbolSearch: () => void;
}

/**
 * Isolated Symbol Price Strip: ONLY this tiny leaf re-renders on live price ticks.
 */
const SymbolPriceStrip: React.FC<{
  symbol: MarketSymbol;
  onOpenSearch: () => void;
}> = React.memo(({ symbol, onOpenSearch }) => {
  const quote = useSyncExternalStore(
    (cb) => marketStore.subscribeQuote(symbol.tvSymbol, cb),
    () => marketStore.getQuote(symbol.tvSymbol),
  );
  const [flash, setFlash] = useState<'up' | 'down' | null>(null);
  const prevPriceRef = useRef<number | null>(null);

  useEffect(() => {
    if (!quote) return;
    if (prevPriceRef.current !== null && quote.price !== prevPriceRef.current) {
      const dir = quote.price > prevPriceRef.current ? 'up' : 'down';
      setFlash(dir);
      const t = window.setTimeout(() => setFlash(null), 420);
      prevPriceRef.current = quote.price;
      return () => window.clearTimeout(t);
    }
    prevPriceRef.current = quote.price;
  }, [quote?.price]);

  const isBinance = Boolean(symbol.binanceSymbol);
  const isPositive = (quote?.changePercent24h ?? 0) >= 0;

  return (
    <div className="symbol-strip">
      <button
        type="button"
        className="symbol-strip-id"
        onClick={onOpenSearch}
        title="Switch trading pair (Ctrl+K)"
      >
        <span className="symbol-strip-pair">{symbol.display}</span>
        <span className="symbol-strip-exchange hide-sm">{symbol.exchange}</span>
        <span className="badge badge-muted hide-sm">{ASSET_CLASS_LABELS[symbol.assetClass]}</span>
      </button>

      {isBinance ? (
        quote ? (
          <div className="symbol-strip-metrics">
            <div className={`strip-price ${flash === 'up' ? 'flash-up' : flash === 'down' ? 'flash-down' : ''}`}>
              {formatPrice(quote.price, symbol.decimals)}
            </div>

            <div className="strip-stat">
              <span className="strip-label">24h</span>
              <span className={`strip-value ${isPositive ? 'text-up' : 'text-down'}`}>
                <span className="hide-sm">{formatSignedPrice(quote.change24h, symbol.decimals)} (</span>
                {formatPercent(quote.changePercent24h)}
                <span className="hide-sm">)</span>
              </span>
            </div>

            <div className="strip-stat hide-sm">
              <span className="strip-label">24h High</span>
              <span className="strip-value">{formatPrice(quote.high24h, symbol.decimals)}</span>
            </div>

            <div className="strip-stat hide-sm">
              <span className="strip-label">24h Low</span>
              <span className="strip-value">{formatPrice(quote.low24h, symbol.decimals)}</span>
            </div>

            <div className="strip-stat hide-md">
              <span className="strip-label">24h Vol ({symbol.quote})</span>
              <span className="strip-value">{formatCompactVolume(quote.volumeQuote24h)}</span>
            </div>

            <div className="strip-stat hide-lg">
              <span className="strip-label">Feed</span>
              <span
                className={`badge ${
                  quote.freshness === 'live' ? 'badge-live' : 'badge-warn'
                }`}
                title={`Last update: ${formatAge(quote.updatedAt)}`}
              >
                {quote.freshness === 'live'
                  ? quote.source === 'binance-ws'
                    ? 'LIVE WS'
                    : 'LIVE REST'
                  : 'STALE'}
              </span>
            </div>
          </div>
        ) : (
          <div className="symbol-strip-metrics">
            <span className="strip-loading">Awaiting live Binance quote…</span>
          </div>
        )
      ) : (
        <div className="symbol-strip-metrics">
          <span
            className="badge badge-info"
            title="This client-only terminal streams REST/WS quotes for Binance crypto pairs. Stocks, forex, and commodities update live inside the TradingView chart iframe."
          >
            LIVE IN CHART
          </span>
          <span className="strip-hint">
            External REST/WS quote feed not bundled for {symbol.exchange} — prices shown inside TradingView widget.
          </span>
        </div>
      )}
    </div>
  );
});

/**
 * Isolated status overlay watching ONLY scriptStatus so TradingViewChart never re-renders on ticks.
 */
const ChartScriptOverlay: React.FC<{
  symbol: MarketSymbol;
  theme: ThemeMode;
  intervalLabel: string;
  onRetry: () => void;
}> = ({ symbol, theme, intervalLabel, onRetry }) => {
  const telemetry = useSyncExternalStore(
    telemetryStore.subscribe,
    telemetryStore.getSnapshot,
  );
  const { scriptStatus, scriptError, simulateBlocked } = telemetry;

  if (scriptStatus === 'ready') return null;

  if (scriptStatus === 'loading' || scriptStatus === 'idle') {
    return (
      <div className="chart-overlay chart-overlay-loading" aria-live="polite">
        <div className="spinner" />
        <div className="overlay-title">Loading TradingView Advanced Chart…</div>
        <div className="overlay-sub">
          Lazy-loading <code>s3.tradingview.com/tv.js</code>
          {telemetry.scriptLoadAttempts > 1 ? ` (attempt #${telemetry.scriptLoadAttempts})` : ''}
        </div>
      </div>
    );
  }

  return (
    <div className="chart-fallback-container" role="region" aria-label="Fallback chart">
      <div className="fallback-banner">
        <div className="fallback-banner-left">
          {scriptStatus === 'offline' ? (
            <WifiOff size={15} className="text-warn" />
          ) : (
            <AlertTriangle size={15} className="text-warn" />
          )}
          <div>
            <strong>
              {scriptStatus === 'offline'
                ? 'Offline — TradingView unavailable'
                : 'TradingView script blocked or unreachable'}
            </strong>
            <span className="fallback-banner-reason">
              {scriptError ?? 'Unable to reach https://s3.tradingview.com/tv.js.'}
              {symbol.binanceSymbol ? ' Showing real Binance kline fallback chart below.' : ''}
            </span>
          </div>
        </div>
        <div className="fallback-banner-actions">
          {simulateBlocked && (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => {
                resetSimulatedBlock();
                onRetry();
              }}
            >
              Restore TradingView
            </button>
          )}
          {!simulateBlocked && (
            <button type="button" className="btn btn-sm btn-primary" onClick={onRetry}>
              <RefreshCw size={12} />
              <span>Retry tv.js</span>
            </button>
          )}
        </div>
      </div>

      <div className="fallback-body">
        <FallbackKlineChart
          symbolDisplay={symbol.display}
          decimals={symbol.decimals}
          theme={theme}
          intervalLabel={intervalLabel}
          isCrypto={Boolean(symbol.binanceSymbol)}
        />
      </div>
    </div>
  );
};

export const ChartWorkspace: React.FC<ChartWorkspaceProps> = ({
  activeSymbol,
  interval,
  theme,
  chartStyle,
  timezone,
  studies,
  hideSideToolbar,
  hideTopToolbar,
  protectDrawings,
  reloadNonce,
  reloadReason,
  isFullscreen,
  onRequestInterval,
  onRequestChartStyle,
  onRequestToggleStudy,
  onRequestSetStudies,
  onToggleSideToolbar,
  onRequestManualReload,
  onToggleFullscreen,
  onOpenSymbolSearch,
}) => {
  const [styleOpen, setStyleOpen] = useState(false);
  const [studiesOpen, setStudiesOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const styleMenuRef = useRef<HTMLDivElement | null>(null);
  const studiesMenuRef = useRef<HTMLDivElement | null>(null);

  const handleCopyShareLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}#/chart?symbol=${encodeURIComponent(activeSymbol.tvSymbol)}&tf=${encodeURIComponent(interval)}`;
    try {
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 1600);
    } catch {
      // Clipboard API may be blocked in insecure contexts
    }
  };

  // Only read simulateBlocked when changed — isolated via narrow selector
  const simulateBlocked = useSyncExternalStore(
    telemetryStore.subscribe,
    () => telemetryStore.getSnapshot().simulateBlocked,
  );

  // Stable primitive studies key prevents unnecessary TradingViewChart re-renders
  const studiesKey = useMemo(() => [...studies].sort().join(','), [studies]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (styleMenuRef.current && !styleMenuRef.current.contains(e.target as Node)) {
        setStyleOpen(false);
      }
      if (studiesMenuRef.current && !studiesMenuRef.current.contains(e.target as Node)) {
        setStudiesOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStyleOpen(false);
        setStudiesOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const currentStyle = CHART_STYLES.find((c) => c.value === chartStyle) ?? CHART_STYLES[0];
  const intervalLabel = TIMEFRAME_MAP[interval]?.shortLabel ?? interval;

  return (
    <section className="chart-workspace" aria-label="Chart workspace">
      <SymbolPriceStrip symbol={activeSymbol} onOpenSearch={onOpenSymbolSearch} />

      <div className="chart-toolbar">
        <div className="toolbar-group toolbar-timeframes" role="group" aria-label="Timeframes">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf.value}
              type="button"
              className={`tf-btn ${interval === tf.value ? 'active' : ''}`}
              onClick={() => onRequestInterval(tf.value)}
              title={`${tf.label}${protectDrawings ? ' (Protect Drawings ON)' : ''}`}
            >
              {tf.shortLabel}
            </button>
          ))}
        </div>

        <div className="toolbar-divider" />

        {/* Chart Type selector */}
        <div className="toolbar-dropdown" ref={styleMenuRef}>
          <button
            type="button"
            className="toolbar-btn"
            onClick={() => setStyleOpen((v) => !v)}
            title="Chart type"
          >
            <BarChart2 size={13} />
            <span>{currentStyle.shortLabel}</span>
            <ChevronDown size={12} />
          </button>
          {styleOpen && (
            <div className="dropdown-menu">
              <div className="dropdown-header">Chart Type</div>
              {CHART_STYLES.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`dropdown-item ${chartStyle === opt.value ? 'selected' : ''}`}
                  onClick={() => {
                    setStyleOpen(false);
                    onRequestChartStyle(opt.value);
                  }}
                >
                  <span>{opt.label}</span>
                  {chartStyle === opt.value && <span className="check-dot" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Indicators quick preset dropdown */}
        <div className="toolbar-dropdown" ref={studiesMenuRef}>
          <button
            type="button"
            className="toolbar-btn"
            onClick={() => setStudiesOpen((v) => !v)}
            title="Default TradingView indicator studies"
          >
            <Activity size={13} />
            <span>Indicators</span>
            {studies.length > 0 && <span className="pill-count">{studies.length}</span>}
            <ChevronDown size={12} />
          </button>
          {studiesOpen && (
            <div className="dropdown-menu dropdown-menu-wide">
              <div className="dropdown-header">Initial Widget Studies</div>
              <div className="dropdown-note">
                Toggling studies recreates the free <code>tv.js</code> iframe. For zero-reload
                indicators, use the chart&apos;s built-in <strong>fx Indicators</strong> button.
              </div>
              <div className="preset-row">
                {([
                  ['Trend', ['SMA', 'EMA', 'VOL'] as StudyId[]],
                  ['Momentum', ['RSI', 'MACD', 'VOL'] as StudyId[]],
                  ['Volatility', ['BB', 'VWAP', 'VOL'] as StudyId[]],
                  ['Clear', [] as StudyId[]],
                ] as const).map(([label, list]) => (
                  <button
                    key={label}
                    type="button"
                    className="preset-chip"
                    onClick={() => {
                      setStudiesOpen(false);
                      onRequestSetStudies(list, `${label} preset`);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {STUDIES.map((s) => {
                const active = studies.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={`dropdown-item ${active ? 'selected' : ''}`}
                    onClick={() => onRequestToggleStudy(s.id)}
                  >
                    <div className="dropdown-item-col">
                      <span>{s.label}</span>
                      <span className="dropdown-item-sub">{s.shortLabel} · {s.category}</span>
                    </div>
                    <span className={`toggle-chip ${active ? 'on' : ''}`}>
                      {active ? 'ON' : 'OFF'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="toolbar-spacer" />

        <div className="toolbar-group toolbar-actions">
          <span
            className={`protect-indicator ${protectDrawings ? 'on' : ''}`}
            title={
              protectDrawings
                ? 'Drawing Protection ON — asks before recreating the iframe'
                : 'Routine 5s updates never reload the chart iframe'
            }
          >
            {protectDrawings ? <ShieldCheck size={12} /> : <ShieldAlert size={12} />}
            <span className="hide-lg">{protectDrawings ? 'Protected' : 'Iframe Stable'}</span>
          </span>

          <button
            type="button"
            className={`toolbar-btn ${!hideSideToolbar ? 'active-subtle' : ''}`}
            onClick={onToggleSideToolbar}
            title="Toggle TradingView drawing toolbar (trend lines, fib, rectangle, text, measure)"
          >
            <PenTool size={13} />
            <span className="hide-md">Drawings</span>
          </button>

          <button
            type="button"
            className="toolbar-btn"
            onClick={() => void handleCopyShareLink()}
            title="Copy shareable link to this symbol & timeframe"
            aria-label="Copy shareable link"
          >
            {linkCopied ? <Check size={13} className="text-up" /> : <Share2 size={13} />}
          </button>

          <button
            type="button"
            className="toolbar-btn"
            onClick={onRequestManualReload}
            title="Manually reload TradingView widget iframe"
          >
            <RefreshCw size={13} />
          </button>

          <button
            type="button"
            className="toolbar-btn"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Exit fullscreen (Alt+F)' : 'Fullscreen chart (Alt+F)'}
          >
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>
        </div>
      </div>

      <div className="chart-stage">
        <ErrorBoundary title="TradingView Chart Error" onReset={onRequestManualReload}>
          <TradingViewChart
            symbol={activeSymbol.tvSymbol}
            interval={interval}
            theme={theme}
            chartStyle={chartStyle}
            timezone={timezone}
            studiesKey={studiesKey}
            hideSideToolbar={hideSideToolbar}
            hideTopToolbar={hideTopToolbar}
            reloadNonce={reloadNonce}
            reloadReason={reloadReason}
            simulateBlocked={simulateBlocked}
          />
          <ChartScriptOverlay
            symbol={activeSymbol}
            theme={theme}
            intervalLabel={intervalLabel}
            onRetry={onRequestManualReload}
          />
        </ErrorBoundary>
      </div>
    </section>
  );
};

export default ChartWorkspace;
