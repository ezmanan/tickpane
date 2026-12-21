import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  AlertOctagon,
  ChevronDown,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import { OrderBookView, PortfolioView, SignalsView } from './PanelViews';
import { TIMEFRAME_MAP } from '../config/chartConfig';
import { marketDataService } from '../services/marketDataService';
import { resetSimulatedBlock } from '../services/tvScriptLoader';
import { marketStore } from '../store/marketStore';
import { telemetryStore } from '../store/telemetryStore';
import type { MarketSymbol, TimeframeValue } from '../types/market';
import {
  formatAge,
  formatClockTime,
  formatCompactVolume,
  formatPercent,
  formatPrice,
  formatQty,
  formatSignedPrice,
} from '../utils/format';

interface BottomPanelProps {
  activeSymbol: MarketSymbol;
  interval: TimeframeValue;
  height: number;
  onChangeHeight: (height: number) => void;
  onClose: () => void;
  onRequestWidgetReload: () => void;
}

const IndicatorsView: React.FC<{ activeSymbol: MarketSymbol; interval: TimeframeValue }> = ({
  activeSymbol,
  interval,
}) => {
  const snap = useSyncExternalStore(marketStore.subscribeIndicators, marketStore.getIndicators);

  if (!activeSymbol.binanceSymbol) {
    return (
      <div className="bottom-empty">
        Client-side indicator telemetry (SMA, EMA, RSI, Stoch RSI, MACD, Bollinger Bands, ATR,
        VWAP) is computed from real Binance klines for crypto pairs. For{' '}
        <strong>{activeSymbol.tvSymbol}</strong>, use the built-in <strong>fx Indicators</strong>{' '}
        button inside the TradingView chart.
      </div>
    );
  }

  if (!snap || snap.symbol !== activeSymbol.tvSymbol) {
    return (
      <div className="bottom-empty">
        Fetching {TIMEFRAME_MAP[interval]?.shortLabel ?? interval} klines from Binance to compute
        live indicators…
      </div>
    );
  }

  const d = activeSymbol.decimals;
  const rsi = snap.rsi14;
  const rsiZone = rsi === null ? 'neutral' : rsi >= 70 ? 'overbought' : rsi <= 30 ? 'oversold' : 'neutral';
  const macdHist = snap.macd?.histogram ?? 0;

  return (
    <div className="indicators-grid">
      <div className="ind-card">
        <div className="ind-head">
          <span>SMA</span>
          <span className="ind-meta">{TIMEFRAME_MAP[snap.interval]?.shortLabel}</span>
        </div>
        <div className="ind-rows">
          <div className="ind-row"><span>SMA 20</span><strong>{formatPrice(snap.sma20, d)}</strong></div>
          <div className="ind-row"><span>SMA 50</span><strong>{formatPrice(snap.sma50, d)}</strong></div>
          <div className="ind-row"><span>SMA 200</span><strong>{formatPrice(snap.sma200, d)}</strong></div>
        </div>
      </div>

      <div className="ind-card">
        <div className="ind-head">
          <span>EMA</span>
          <span className="ind-meta">{snap.candleCount} bars</span>
        </div>
        <div className="ind-rows">
          <div className="ind-row"><span>EMA 9</span><strong>{formatPrice(snap.ema9, d)}</strong></div>
          <div className="ind-row"><span>EMA 21</span><strong>{formatPrice(snap.ema21, d)}</strong></div>
          <div className="ind-row"><span>EMA 50</span><strong>{formatPrice(snap.ema50, d)}</strong></div>
        </div>
      </div>

      <div className="ind-card">
        <div className="ind-head">
          <span>RSI (14)</span>
          <span className={`badge ${rsiZone === 'overbought' ? 'badge-down' : rsiZone === 'oversold' ? 'badge-live' : 'badge-muted'}`}>
            {rsiZone.toUpperCase()}
          </span>
        </div>
        <div className="ind-big-val">
          {rsi !== null ? rsi.toFixed(2) : '—'}
        </div>
        <div className="rsi-bar">
          <div className="rsi-track">
            <div className="rsi-zone-low" />
            <div className="rsi-zone-high" />
            {rsi !== null && (
              <div className="rsi-marker" style={{ left: `${Math.max(0, Math.min(100, rsi))}%` }} />
            )}
          </div>
          <div className="rsi-scale">
            <span>0</span><span>30</span><span>50</span><span>70</span><span>100</span>
          </div>
        </div>
        <div className="ind-subline">
          <span>Stoch RSI %K</span>
          <strong className="mono">{snap.stochRsiK !== null ? snap.stochRsiK.toFixed(1) : '—'}</strong>
        </div>
      </div>

      <div className="ind-card">
        <div className="ind-head">
          <span>MACD (12, 26, 9)</span>
          <span className={`badge ${macdHist >= 0 ? 'badge-live' : 'badge-down'}`}>
            {snap.macd ? (macdHist >= 0 ? 'BULL' : 'BEAR') : 'N/A'}
          </span>
        </div>
        <div className="ind-rows">
          <div className="ind-row"><span>MACD Line</span><strong>{snap.macd ? formatPrice(snap.macd.line, d > 4 ? Math.max(d, 8) : d > 2 ? 4 : 2) : '—'}</strong></div>
          <div className="ind-row"><span>Signal</span><strong>{snap.macd ? formatPrice(snap.macd.signal, d > 4 ? Math.max(d, 8) : d > 2 ? 4 : 2) : '—'}</strong></div>
          <div className="ind-row">
            <span>Histogram</span>
            <strong className={macdHist >= 0 ? 'text-up' : 'text-down'}>
              {snap.macd ? formatSignedPrice(macdHist, d > 4 ? Math.max(d, 8) : d > 2 ? 4 : 2) : '—'}
            </strong>
          </div>
        </div>
      </div>

      <div className="ind-card">
        <div className="ind-head">
          <span>Bollinger (20, 2)</span>
          <span className="ind-meta">BW {snap.bollinger ? `${snap.bollinger.bandwidth.toFixed(2)}%` : '—'}</span>
        </div>
        <div className="ind-rows">
          <div className="ind-row"><span>Upper</span><strong>{formatPrice(snap.bollinger?.upper, d)}</strong></div>
          <div className="ind-row"><span>Lower</span><strong>{formatPrice(snap.bollinger?.lower, d)}</strong></div>
          <div className="ind-row">
            <span>ATR (14)</span>
            <strong>
              {snap.atr14 !== null ? `${formatPrice(snap.atr14, d)} (${((snap.atr14 / snap.lastClose) * 100).toFixed(2)}%)` : '—'}
            </strong>
          </div>
        </div>
      </div>

      <div className="ind-card">
        <div className="ind-head">
          <span>VWAP &amp; Volume</span>
          <span className="ind-meta">{formatClockTime(snap.computedAt)}</span>
        </div>
        <div className="ind-rows">
          <div className="ind-row"><span>Session VWAP</span><strong>{formatPrice(snap.vwap, d)}</strong></div>
          <div className="ind-row"><span>Bar Volume</span><strong>{formatCompactVolume(snap.volumeCurrent)}</strong></div>
          <div className="ind-row">
            <span>Vol / SMA20</span>
            <strong className={(snap.volumeRatio ?? 0) >= 1.2 ? 'text-warn' : ''}>
              {snap.volumeRatio !== null ? `${snap.volumeRatio.toFixed(2)}x` : '—'}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
};

const MarketDataView: React.FC<{ activeSymbol: MarketSymbol }> = ({ activeSymbol }) => {
  const quote = useSyncExternalStore(
    (cb) => marketStore.subscribeQuote(activeSymbol.tvSymbol, cb),
    () => marketStore.getQuote(activeSymbol.tvSymbol),
  );

  if (!activeSymbol.binanceSymbol) {
    return (
      <div className="bottom-empty">
        Market snapshot metrics are streamed via Binance public APIs for crypto pairs. For{' '}
        <strong>{activeSymbol.tvSymbol}</strong>, inspect live OHLC/volume directly in the chart.
      </div>
    );
  }

  if (!quote) {
    return <div className="bottom-empty">Awaiting real 24h market snapshot from Binance…</div>;
  }

  const d = activeSymbol.decimals;
  const spread =
    quote.askPrice && quote.bidPrice && quote.bidPrice > 0
      ? quote.askPrice - quote.bidPrice
      : null;
  const spreadBps =
    spread !== null && quote.bidPrice ? (spread / quote.bidPrice) * 10000 : null;

  const range = quote.high24h - quote.low24h;
  const rangePct = range > 0 ? Math.max(0, Math.min(100, ((quote.price - quote.low24h) / range) * 100)) : 50;

  return (
    <div className="market-data-wrap">
      <div className="range-bar-card">
        <div className="range-bar-labels mono">
          <span className="text-down">24h Low {formatPrice(quote.low24h, d)}</span>
          <span className="text-muted">Position in Range: <strong>{rangePct.toFixed(1)}%</strong></span>
          <span className="text-up">24h High {formatPrice(quote.high24h, d)}</span>
        </div>
        <div className="range-track">
          <div className="range-fill" style={{ width: `${rangePct}%` }} />
          <div className="range-dot" style={{ left: `${rangePct}%` }} />
        </div>
      </div>

      <div className="market-data-grid">
      <div className="md-item"><span>Open 24h</span><strong>{formatPrice(quote.open24h, d)}</strong></div>
      <div className="md-item"><span>High 24h</span><strong className="text-up">{formatPrice(quote.high24h, d)}</strong></div>
      <div className="md-item"><span>Low 24h</span><strong className="text-down">{formatPrice(quote.low24h, d)}</strong></div>
      <div className="md-item"><span>Weighted Avg (24h)</span><strong>{formatPrice(quote.weightedAvgPrice, d)}</strong></div>
      <div className="md-item"><span>Best Bid</span><strong className="text-up">{formatPrice(quote.bidPrice, d)}</strong></div>
      <div className="md-item"><span>Best Ask</span><strong className="text-down">{formatPrice(quote.askPrice, d)}</strong></div>
      <div className="md-item">
        <span>Spread</span>
        <strong>
          {spread !== null ? `${formatPrice(spread, d)} (${spreadBps?.toFixed(2)} bps)` : '—'}
        </strong>
      </div>
      <div className="md-item"><span>Base Volume</span><strong>{formatCompactVolume(quote.volumeBase24h)}</strong></div>
      <div className="md-item"><span>Quote Vol ({activeSymbol.quote})</span><strong>{formatCompactVolume(quote.volumeQuote24h)}</strong></div>
      <div className="md-item"><span>24h Trades</span><strong>{quote.tradeCount24h?.toLocaleString('en-US') ?? '—'}</strong></div>
      <div className="md-item"><span>24h Change %</span><strong className={quote.changePercent24h >= 0 ? 'text-up' : 'text-down'}>{formatPercent(quote.changePercent24h)}</strong></div>
      <div className="md-item">
        <span>Data Source / Age</span>
        <strong>{quote.source} · {formatAge(quote.updatedAt)}</strong>
      </div>
    </div>
    </div>
  );
};

const TradeTapeView: React.FC<{ activeSymbol: MarketSymbol }> = ({ activeSymbol }) => {
  const trades = useSyncExternalStore(marketStore.subscribeTrades, marketStore.getTrades);

  if (!activeSymbol.binanceSymbol) {
    return (
      <div className="bottom-empty">
        Live trade tape uses Binance <code>@aggTrade</code> WebSocket streams (crypto pairs only).
      </div>
    );
  }

  if (trades.length === 0) {
    return (
      <div className="bottom-empty">
        Waiting for live aggregated trades on <strong>{activeSymbol.binanceSymbol}</strong>…
      </div>
    );
  }

  return (
    <div className="tape-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Time</th>
            <th>Side</th>
            <th className="num">Price ({activeSymbol.quote})</th>
            <th className="num">Size</th>
            <th className="num">Notional ({activeSymbol.quote})</th>
          </tr>
        </thead>
        <tbody>
          {trades.map((t) => {
            const isBuy = !t.isBuyerMaker;
            return (
              <tr key={t.id}>
                <td className="mono text-muted">{formatClockTime(t.time, true)}</td>
                <td className={isBuy ? 'text-up' : 'text-down'}>{isBuy ? 'BUY' : 'SELL'}</td>
                <td className={`num mono ${isBuy ? 'text-up' : 'text-down'}`}>
                  {formatPrice(t.price, activeSymbol.decimals)}
                </td>
                <td className="num mono">{formatQty(t.qty)}</td>
                <td className="num mono text-muted">{formatCompactVolume(t.quoteQty)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

const WidgetMonitorView: React.FC<{ onRequestWidgetReload: () => void }> = ({
  onRequestWidgetReload,
}) => {
  const t = useSyncExternalStore(telemetryStore.subscribe, telemetryStore.getSnapshot);

  return (
    <div className="monitor-grid">
      <div className="monitor-card">
        <div className="ind-head"><span>Iframe Lifecycle Proof</span><span className="badge badge-live">ISOLATED</span></div>
        <div className="ind-rows">
          <div className="ind-row"><span>Total Widget Mounts</span><strong className="text-up">{t.widgetMountCount}</strong></div>
          <div className="ind-row"><span>5s Polls Since Mount</span><strong>{t.pollTicksSinceMount}</strong></div>
          <div className="ind-row"><span>WS Messages Since Mount</span><strong>{t.wsMessagesSinceMount}</strong></div>
          <div className="ind-row"><span>Last Mount Reason</span><strong>{t.lastMountReason}</strong></div>
          <div className="ind-row"><span>Last Mounted Symbol / TF</span><strong>{t.lastReloadSymbol ?? '—'} · {t.lastReloadInterval ?? '—'}</strong></div>
        </div>
      </div>

      <div className="monitor-card">
        <div className="ind-head"><span>TradingView Script Loader</span><span className={`badge ${t.scriptStatus === 'ready' ? 'badge-live' : t.scriptStatus === 'loading' ? 'badge-warn' : 'badge-down'}`}>{t.scriptStatus.toUpperCase()}</span></div>
        <div className="ind-rows">
          <div className="ind-row"><span>Load Attempts</span><strong>{t.scriptLoadAttempts}</strong></div>
          <div className="ind-row"><span>Load Latency</span><strong>{t.scriptLoadLatencyMs !== null ? `${t.scriptLoadLatencyMs} ms` : '—'}</strong></div>
          <div className="ind-row"><span>Last Poll Latency</span><strong>{t.lastPollLatencyMs !== null ? `${t.lastPollLatencyMs} ms` : '—'}</strong></div>
          <div className="ind-row"><span>WS Reconnects</span><strong>{t.wsReconnectCount}</strong></div>
          <div className="ind-row"><span>Last Error</span><strong className={t.lastPollError || t.scriptError ? 'text-down' : 'text-muted'}>{t.scriptError ?? t.lastPollError ?? 'None'}</strong></div>
        </div>
      </div>

      <div className="monitor-card monitor-actions-card">
        <div className="ind-head"><span>Diagnostics &amp; Recovery Tests</span></div>
        <p className="monitor-note">
          Focused WebSocket streams power the active pair, watchlist, and alerts while chunked
          5-second REST polls keep the full catalog fresh (paused automatically in hidden tabs) —
          never recreating the TradingView iframe.
        </p>
        <div className="monitor-btns">
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => marketDataService.forcePollAndCandles()}
          >
            <RefreshCw size={12} />
            <span>Trigger 5s Poll Now</span>
          </button>

          {!t.simulateBlocked ? (
            <button
              type="button"
              className="btn btn-sm btn-warn"
              onClick={() => telemetryStore.setSimulateBlocked(true)}
            >
              <AlertOctagon size={12} />
              <span>Test Blocked tv.js Fallback</span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => {
                resetSimulatedBlock();
                onRequestWidgetReload();
              }}
            >
              <RotateCcw size={12} />
              <span>Restore tv.js Widget</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const BottomPanel: React.FC<BottomPanelProps> = ({
  activeSymbol,
  interval,
  height,
  onChangeHeight,
  onClose,
  onRequestWidgetReload,
}) => {
  const [tab, setTab] = useState<'indicators' | 'signals' | 'market' | 'book' | 'trades' | 'portfolio' | 'monitor'>('indicators');
  const [dragging, setDragging] = useState(false);
  const panelRef = useRef<HTMLElement | null>(null);
  const draggingRef = useRef(false);
  const currentHeightRef = useRef(height);
  const rafRef = useRef<number | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    currentHeightRef.current = height;
    if (!draggingRef.current && panelRef.current) {
      panelRef.current.style.height = `${height}px`;
    }
  }, [height]);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  const startResize = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();

    // Clean up any stale drag session first
    cleanupRef.current?.();

    const handle = e.currentTarget;
    const panel = panelRef.current;
    if (!panel) return;

    const pointerId = e.pointerId;
    const startY = e.clientY;
    const startH = panel.getBoundingClientRect().height || currentHeightRef.current;
    const parentH = panel.parentElement?.clientHeight ?? window.innerHeight;
    // Reserve room for symbol strip (~42px) + chart toolbar (34px) + chart stage min-height (220px)
    const maxH = Math.max(120, Math.min(520, Math.floor(parentH - 296)));
    let pendingH = Math.max(120, Math.min(maxH, Math.round(startH)));

    draggingRef.current = true;
    setDragging(true);
    document.documentElement.setAttribute('data-resizing', 'true');

    try {
      handle.setPointerCapture(pointerId);
    } catch {
      // Safe fallback if browser declines pointer capture
    }

    const applyHeight = () => {
      rafRef.current = null;
      if (panelRef.current) {
        panelRef.current.style.height = `${pendingH}px`;
      }
      currentHeightRef.current = pendingH;
    };

    const onMove = (ev: PointerEvent) => {
      if (!draggingRef.current || ev.pointerId !== pointerId) return;
      const delta = startY - ev.clientY;
      const next = Math.max(120, Math.min(maxH, Math.round(startH + delta)));
      if (next === pendingH) return;
      pendingH = next;
      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(applyHeight);
      }
    };

    const finish = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      setDragging(false);
      document.documentElement.removeAttribute('data-resizing');

      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      if (panelRef.current) {
        panelRef.current.style.height = `${pendingH}px`;
      }
      currentHeightRef.current = pendingH;

      try {
        if (handle.hasPointerCapture(pointerId)) {
          handle.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore release errors
      }

      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      window.removeEventListener('blur', finish);
      cleanupRef.current = null;

      if (pendingH !== height) {
        onChangeHeight(pendingH);
      }
    };

    cleanupRef.current = finish;
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
    window.addEventListener('blur', finish);
  };

  return (
    <section
      ref={panelRef}
      className={`bottom-panel ${dragging ? 'is-resizing' : ''}`}
      style={{ height: draggingRef.current ? currentHeightRef.current : height }}
      aria-label="Market analytics panel"
    >
      <div
        className={`bottom-resizer ${dragging ? 'dragging' : ''}`}
        onPointerDown={startResize}
        role="separator"
        aria-orientation="horizontal"
        aria-label="Resize bottom panel"
        title="Drag to resize panel"
      />
      <div className="bottom-tabs">
        <div className="bottom-tabs-left" role="tablist">
          {([
            ['indicators', 'Indicators'],
            ['signals', 'Signals'],
            ['market', 'Market Stats'],
            ['book', 'Order Book'],
            ['trades', 'Recent Trades'],
            ['portfolio', 'Portfolio'],
            ['monitor', 'Widget Monitor'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`panel-tab ${tab === id ? 'active' : ''}`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="icon-btn icon-btn-sm"
          onClick={onClose}
          title="Collapse bottom panel"
        >
          <ChevronDown size={14} />
        </button>
      </div>

      <div className="bottom-content">
        {tab === 'indicators' && <IndicatorsView activeSymbol={activeSymbol} interval={interval} />}
        {tab === 'signals' && <SignalsView activeSymbol={activeSymbol} />}
        {tab === 'market' && <MarketDataView activeSymbol={activeSymbol} />}
        {tab === 'book' && <OrderBookView activeSymbol={activeSymbol} />}
        {tab === 'portfolio' && <PortfolioView />}
        {tab === 'trades' && <TradeTapeView activeSymbol={activeSymbol} />}
        {tab === 'monitor' && <WidgetMonitorView onRequestWidgetReload={onRequestWidgetReload} />}
      </div>
    </section>
  );
};
