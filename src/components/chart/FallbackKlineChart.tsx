import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { marketStore } from '../../store/marketStore';
import type { ThemeMode } from '../../types/market';
import { formatClockTime, formatCompactVolume, formatPrice } from '../../utils/format';
import { computeEMASeries, computeSMASeries } from '../../utils/indicators';

interface FallbackKlineChartProps {
  symbolDisplay: string;
  decimals: number;
  theme: ThemeMode;
  intervalLabel: string;
  isCrypto: boolean;
}

type FallbackMode = 'candles' | 'line' | 'area';

/**
 * Real-data HTML5 Canvas candlestick/line/area fallback rendered from Binance klines
 * whenever s3.tradingview.com/tv.js is blocked, timed out, or offline.
 * Supports wheel zoom, drag panning across available history, SMA/EMA/BB overlays, and crosshair OHLCV.
 * Never fabricates candles.
 */
export const FallbackKlineChart: React.FC<FallbackKlineChartProps> = ({
  symbolDisplay,
  decimals,
  theme,
  intervalLabel,
  isCrypto,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ active: boolean; startX: number; startOffset: number }>({
    active: false,
    startX: 0,
    startOffset: 0,
  });

  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [hoverY, setHoverY] = useState<number | null>(null);
  const [barCount, setBarCount] = useState(110);
  const [panOffset, setPanOffset] = useState(0); // bars shifted back from live right edge
  const [mode, setMode] = useState<FallbackMode>('candles');
  const [showSMA, setShowSMA] = useState(true);
  const [showEMA, setShowEMA] = useState(true);
  const [showBB, setShowBB] = useState(false);
  const [size, setSize] = useState({ width: 800, height: 420 });

  const candleState = useSyncExternalStore(
    marketStore.subscribeCandles,
    marketStore.getCandleState,
  );

  // Reset pan when symbol/interval changes
  useEffect(() => {
    setPanOffset(0);
  }, [candleState.key]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setSize({ width: Math.floor(rect.width), height: Math.floor(rect.height) });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [isCrypto, candleState.candles.length > 0]);

  const totalBars = candleState.candles.length;
  const maxPan = Math.max(0, totalBars - Math.min(totalBars, barCount));
  const clampedPan = Math.max(0, Math.min(maxPan, panOffset));
  const endIdx = totalBars - clampedPan;
  const startIdx = Math.max(0, endIdx - barCount);
  const visibleCandles = candleState.candles.slice(startIdx, endIdx);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size.width * dpr;
    canvas.height = size.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = theme === 'dark';
    const bg = isDark ? '#080B10' : '#FFFFFF';
    const grid = isDark ? 'rgba(137,148,165,0.08)' : 'rgba(15,23,42,0.07)';
    const axisBorder = isDark ? '#1A2332' : '#D6DEE9';
    const text = isDark ? '#566273' : '#64748B';
    const up = isDark ? '#16C784' : '#059669';
    const down = isDark ? '#EA3943' : '#DC2626';
    const emaCol = '#F0B90B';
    const smaCol = '#2962FF';
    const bbCol = isDark ? 'rgba(56,189,248,0.48)' : 'rgba(2,132,199,0.5)';
    const bbFill = isDark ? 'rgba(56,189,248,0.06)' : 'rgba(2,132,199,0.08)';
    const crossCol = isDark ? 'rgba(137,148,165,0.45)' : 'rgba(71,85,105,0.45)';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size.width, size.height);

    if (visibleCandles.length === 0) return;

    const padTop = 14;
    const padRight = 84;
    const padBottom = 26;
    const padLeft = 10;
    const plotW = Math.max(100, size.width - padLeft - padRight);
    const totalPlotH = Math.max(100, size.height - padTop - padBottom);
    const priceH = totalPlotH * 0.8;
    const volTop = padTop + totalPlotH * 0.83;
    const volH = totalPlotH * 0.17;

    const fullCloses = candleState.candles.map((c) => c.close);
    const sma20 = showSMA ? computeSMASeries(fullCloses, 20).slice(startIdx, endIdx) : [];
    const ema9 = showEMA ? computeEMASeries(fullCloses, 9).slice(startIdx, endIdx) : [];

    const bbUpper: (number | null)[] = new Array(visibleCandles.length).fill(null);
    const bbLower: (number | null)[] = new Array(visibleCandles.length).fill(null);
    if (showBB) {
      for (let i = 0; i < visibleCandles.length; i++) {
        const globalIdx = startIdx + i;
        if (globalIdx < 19) continue;
        const win = fullCloses.slice(globalIdx - 19, globalIdx + 1);
        const mean = win.reduce((a, v) => a + v, 0) / 20;
        const sd = Math.sqrt(win.reduce((a, v) => a + (v - mean) ** 2, 0) / 20);
        bbUpper[i] = mean + 2 * sd;
        bbLower[i] = mean - 2 * sd;
      }
    }

    let minP = Infinity;
    let maxP = -Infinity;
    let maxV = 0;
    for (let i = 0; i < visibleCandles.length; i++) {
      const c = visibleCandles[i];
      if (c.low < minP) minP = c.low;
      if (c.high > maxP) maxP = c.high;
      if (showBB) {
        if (bbLower[i] !== null && (bbLower[i] as number) < minP) minP = bbLower[i] as number;
        if (bbUpper[i] !== null && (bbUpper[i] as number) > maxP) maxP = bbUpper[i] as number;
      }
      if (c.volume > maxV) maxV = c.volume;
    }
    const pPad = (maxP - minP || maxP * 0.01 || 1) * 0.08;
    minP -= pPad;
    maxP += pPad;
    const pRange = maxP - minP || 1;

    const yForPrice = (p: number) => padTop + (1 - (p - minP) / pRange) * priceH;
    const priceForY = (y: number) => maxP - ((y - padTop) / priceH) * pRange;
    const step = plotW / visibleCandles.length;
    const bodyW = Math.max(2, Math.min(12, step * 0.68));

    // Axis hairlines
    ctx.strokeStyle = axisBorder;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(Math.round(padLeft + plotW) + 0.5, 0);
    ctx.lineTo(Math.round(padLeft + plotW) + 0.5, size.height - padBottom);
    ctx.moveTo(0, Math.round(size.height - padBottom) + 0.5);
    ctx.lineTo(size.width, Math.round(size.height - padBottom) + 0.5);
    ctx.stroke();

    // Horizontal grid lines + price scale
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    ctx.font = '10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = text;
    ctx.textAlign = 'left';
    const gridSteps = 5;
    for (let i = 0; i <= gridSteps; i++) {
      const val = minP + (pRange * i) / gridSteps;
      const y = Math.round(yForPrice(val)) + 0.5;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(padLeft + plotW, y);
      ctx.stroke();
      ctx.fillText(formatPrice(val, decimals), padLeft + plotW + 6, y + 3.5);
    }

    // Volume histogram
    if (maxV > 0) {
      for (let i = 0; i < visibleCandles.length; i++) {
        const c = visibleCandles[i];
        const x = padLeft + i * step + step / 2;
        const h = (c.volume / maxV) * volH;
        ctx.fillStyle =
          c.close >= c.open
            ? isDark ? 'rgba(22,199,132,0.22)' : 'rgba(5,150,105,0.24)'
            : isDark ? 'rgba(234,57,67,0.22)' : 'rgba(220,38,38,0.24)';
        ctx.fillRect(x - bodyW / 2, volTop + volH - h, bodyW, h);
      }
    }

    const drawSeries = (series: (number | null)[], color: string, width = 1.3) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < series.length; i++) {
        const v = series[i];
        if (v === null) continue;
        const x = padLeft + i * step + step / 2;
        const y = yForPrice(v);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    };

    // Bollinger Bands shaded channel
    if (showBB) {
      ctx.beginPath();
      let started = false;
      let lastValid = -1;
      for (let i = 0; i < bbUpper.length; i++) {
        if (bbUpper[i] === null) continue;
        const x = padLeft + i * step + step / 2;
        const y = yForPrice(bbUpper[i] as number);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
        lastValid = i;
      }
      for (let i = lastValid; i >= 0; i--) {
        if (bbLower[i] === null) continue;
        ctx.lineTo(padLeft + i * step + step / 2, yForPrice(bbLower[i] as number));
      }
      if (started) {
        ctx.closePath();
        ctx.fillStyle = bbFill;
        ctx.fill();
      }
      drawSeries(bbUpper, bbCol, 1);
      drawSeries(bbLower, bbCol, 1);
    }

    // Price series (Candles / Line / Area)
    if (mode === 'candles') {
      for (let i = 0; i < visibleCandles.length; i++) {
        const c = visibleCandles[i];
        const cx = padLeft + i * step + step / 2;
        const color = c.close >= c.open ? up : down;
        const yHigh = yForPrice(c.high);
        const yLow = yForPrice(c.low);
        const yOpen = yForPrice(c.open);
        const yClose = yForPrice(c.close);

        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(Math.round(cx) + 0.5, yHigh);
        ctx.lineTo(Math.round(cx) + 0.5, yLow);
        ctx.stroke();

        ctx.fillStyle = color;
        const top = Math.min(yOpen, yClose);
        const h = Math.max(1.5, Math.abs(yClose - yOpen));
        ctx.fillRect(cx - bodyW / 2, top, bodyW, h);
      }
    } else {
      const closes = visibleCandles.map((c) => c.close);
      if (mode === 'area') {
        const grad = ctx.createLinearGradient(0, padTop, 0, padTop + priceH);
        grad.addColorStop(0, isDark ? 'rgba(41,98,255,0.24)' : 'rgba(29,78,216,0.2)');
        grad.addColorStop(1, 'rgba(41,98,255,0)');
        ctx.beginPath();
        visibleCandles.forEach((c, i) => {
          const x = padLeft + i * step + step / 2;
          const y = yForPrice(c.close);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.lineTo(padLeft + (visibleCandles.length - 1) * step + step / 2, padTop + priceH);
        ctx.lineTo(padLeft + step / 2, padTop + priceH);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
      }
      drawSeries(closes, '#2962FF', 1.7);
    }

    if (showSMA) drawSeries(sma20, smaCol, 1.25);
    if (showEMA) drawSeries(ema9, emaCol, 1.25);

    // Last price dashed line + right-axis tag
    const last = visibleCandles[visibleCandles.length - 1];
    const lastY = Math.round(yForPrice(last.close)) + 0.5;
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = last.close >= last.open ? up : down;
    ctx.beginPath();
    ctx.moveTo(padLeft, lastY);
    ctx.lineTo(padLeft + plotW, lastY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = last.close >= last.open ? up : down;
    ctx.fillRect(padLeft + plotW + 1, lastY - 9, padRight - 4, 18);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(formatPrice(last.close, decimals), padLeft + plotW + 6, lastY + 3.5);

    // Time axis labels
    ctx.fillStyle = text;
    ctx.textAlign = 'center';
    const labelEvery = Math.max(8, Math.floor(visibleCandles.length / 7));
    for (let i = 0; i < visibleCandles.length; i += labelEvery) {
      const c = visibleCandles[i];
      const d = new Date(c.time);
      const label = `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
      ctx.fillText(label, padLeft + i * step + step / 2, size.height - 8);
    }

    // Crosshair (vertical + horizontal + floating price pill)
    if (hoverIdx !== null && hoverIdx >= 0 && hoverIdx < visibleCandles.length) {
      const cx = Math.round(padLeft + hoverIdx * step + step / 2) + 0.5;
      ctx.strokeStyle = crossCol;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, padTop);
      ctx.lineTo(cx, size.height - padBottom);
      ctx.stroke();
      if (hoverY !== null && hoverY >= padTop && hoverY <= padTop + priceH) {
        const hy = Math.round(hoverY) + 0.5;
        ctx.beginPath();
        ctx.moveTo(padLeft, hy);
        ctx.lineTo(padLeft + plotW, hy);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = isDark ? '#1E2B3D' : '#334155';
        ctx.fillRect(padLeft + plotW + 1, hy - 9, padRight - 4, 18);
        ctx.fillStyle = '#E6EAF0';
        ctx.textAlign = 'left';
        ctx.fillText(formatPrice(priceForY(hoverY), decimals), padLeft + plotW + 6, hy + 3.5);
      } else {
        ctx.setLineDash([]);
      }
    }
  }, [
    visibleCandles,
    candleState.candles,
    startIdx,
    endIdx,
    size,
    theme,
    decimals,
    hoverIdx,
    hoverY,
    mode,
    showSMA,
    showEMA,
    showBB,
  ]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 || visibleCandles.length === 0) return;
    dragRef.current = { active: true, startX: e.clientX, startOffset: clampedPan };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (visibleCandles.length === 0) return;
    const plotW = Math.max(100, size.width - 94);
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX;
      const barPx = plotW / Math.max(1, visibleCandles.length);
      const deltaBars = Math.round(dx / Math.max(2, barPx));
      setPanOffset(Math.max(0, Math.min(maxPan, dragRef.current.startOffset + deltaBars)));
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - 10;
    const y = e.clientY - rect.top;
    const idx = Math.floor((x / plotW) * visibleCandles.length);
    setHoverY(y);
    if (idx >= 0 && idx < visibleCandles.length) {
      setHoverIdx(idx);
    } else {
      setHoverIdx(null);
    }
  };

  const handleMouseUpOrLeave = () => {
    dragRef.current.active = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const delta = e.deltaY > 0 ? 15 : -15;
    setBarCount((n) => Math.max(30, Math.min(240, n + delta)));
  };

  const inspected =
    hoverIdx !== null && visibleCandles[hoverIdx]
      ? visibleCandles[hoverIdx]
      : visibleCandles[visibleCandles.length - 1];

  if (!isCrypto) {
    return (
      <div className="fallback-empty">
        <div className="fallback-empty-title">No local kline fallback for {symbolDisplay}</div>
        <p className="fallback-empty-desc">
          Stocks, forex, indices, and commodities stream directly inside the TradingView widget
          without a bundled public REST API. Restore access to <code>s3.tradingview.com</code> or
          switch to a Binance crypto pair (e.g. BTC/USDT) to use the real-data fallback canvas chart.
        </p>
      </div>
    );
  }

  if (candleState.error && visibleCandles.length === 0) {
    return (
      <div className="fallback-empty">
        <div className="fallback-empty-title">Binance kline data unavailable</div>
        <p className="fallback-empty-desc">{candleState.error}. No fabricated candles are shown.</p>
      </div>
    );
  }

  if (visibleCandles.length === 0) {
    return (
      <div className="fallback-empty">
        <div className="spinner" />
        <div className="fallback-empty-title">Loading real Binance klines…</div>
      </div>
    );
  }

  return (
    <div className="fallback-canvas-wrap">
      <div className="fallback-header-bar">
        <div className="fallback-ohlc-legend">
          <span className="legend-sym">{symbolDisplay} · {intervalLabel}</span>
          {inspected && (
            <>
              <span>T <b>{formatClockTime(inspected.time)}</b></span>
              <span>O <b>{formatPrice(inspected.open, decimals)}</b></span>
              <span>H <b className="text-up">{formatPrice(inspected.high, decimals)}</b></span>
              <span>L <b className="text-down">{formatPrice(inspected.low, decimals)}</b></span>
              <span>C <b>{formatPrice(inspected.close, decimals)}</b></span>
              <span>V <b>{formatCompactVolume(inspected.volume)}</b></span>
              {showSMA && <span className="legend-ma-sma">SMA20</span>}
              {showEMA && <span className="legend-ma-ema">EMA9</span>}
              {showBB && <span className="legend-bb">BB(20,2)</span>}
            </>
          )}
        </div>

        <div className="fallback-controls">
          {(['candles', 'line', 'area'] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={`fb-btn ${mode === m ? 'active' : ''}`}
              onClick={() => setMode(m)}
            >
              {m}
            </button>
          ))}
          <span className="fb-sep" />
          <button
            type="button"
            className={`fb-btn ${showSMA ? 'active' : ''}`}
            onClick={() => setShowSMA((v) => !v)}
            title="Toggle SMA 20"
          >
            SMA
          </button>
          <button
            type="button"
            className={`fb-btn ${showEMA ? 'active' : ''}`}
            onClick={() => setShowEMA((v) => !v)}
            title="Toggle EMA 9"
          >
            EMA
          </button>
          <button
            type="button"
            className={`fb-btn ${showBB ? 'active' : ''}`}
            onClick={() => setShowBB((v) => !v)}
            title="Toggle Bollinger Bands (20, 2)"
          >
            BB
          </button>
          {clampedPan > 0 && (
            <button
              type="button"
              className="fb-btn active"
              onClick={() => setPanOffset(0)}
              title="Jump back to latest live candle"
            >
              Live
            </button>
          )}
          <span className="fb-zoom-label mono" title="Scroll to zoom · drag to pan">{barCount}b</span>
        </div>
      </div>

      <div ref={wrapRef} className="fallback-canvas-area">
        <canvas
          ref={canvasRef}
          className="fallback-canvas"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUpOrLeave}
          onMouseLeave={() => {
            handleMouseUpOrLeave();
            setHoverIdx(null);
            setHoverY(null);
          }}
          onWheel={handleWheel}
        />
      </div>
    </div>
  );
};
