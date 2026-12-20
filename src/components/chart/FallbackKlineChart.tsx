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
 * Supports scroll-wheel zoom, Bollinger Bands overlay, and crosshair readout.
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
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [hoverY, setHoverY] = useState<number | null>(null);
  const [barCount, setBarCount] = useState(110);
  const [mode, setMode] = useState<FallbackMode>('candles');
  const [showBB, setShowBB] = useState(false);
  const [size, setSize] = useState({ width: 800, height: 420 });

  const candleState = useSyncExternalStore(
    marketStore.subscribeCandles,
    marketStore.getCandleState,
  );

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

  const visibleCandles = candleState.candles.slice(-barCount);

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
    const bg = isDark ? '#090a0d' : '#ffffff';
    const grid = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.07)';
    const text = isDark ? '#6b7482' : '#475569';
    const up = isDark ? '#26a69a' : '#059669';
    const down = isDark ? '#ef5350' : '#dc2626';
    const emaCol = '#e6a23c';
    const smaCol = '#2962ff';
    const bbCol = isDark ? 'rgba(90,169,230,0.45)' : 'rgba(2,132,199,0.5)';
    const bbFill = isDark ? 'rgba(90,169,230,0.07)' : 'rgba(2,132,199,0.08)';
    const crossCol = isDark ? 'rgba(163,172,185,0.42)' : 'rgba(71,85,105,0.45)';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size.width, size.height);

    if (visibleCandles.length === 0) return;

    const padTop = 16;
    const padRight = 82;
    const padBottom = 26;
    const padLeft = 10;
    const plotW = Math.max(100, size.width - padLeft - padRight);
    const totalPlotH = Math.max(100, size.height - padTop - padBottom);
    const priceH = totalPlotH * 0.78;
    const volTop = padTop + totalPlotH * 0.82;
    const volH = totalPlotH * 0.18;

    const fullCloses = candleState.candles.map((c) => c.close);
    const offset = Math.max(0, candleState.candles.length - visibleCandles.length);
    const sma20 = computeSMASeries(fullCloses, 20).slice(offset);
    const ema9 = computeEMASeries(fullCloses, 9).slice(offset);

    const bbUpper: (number | null)[] = new Array(visibleCandles.length).fill(null);
    const bbLower: (number | null)[] = new Array(visibleCandles.length).fill(null);
    if (showBB) {
      for (let i = 0; i < visibleCandles.length; i++) {
        const globalIdx = offset + i;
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

    // Grid lines + price axis
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    ctx.font = '11px "IBM Plex Mono", monospace';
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
      ctx.fillText(formatPrice(val, decimals), padLeft + plotW + 6, y + 4);
    }

    // Volume bars
    if (maxV > 0) {
      for (let i = 0; i < visibleCandles.length; i++) {
        const c = visibleCandles[i];
        const x = padLeft + i * step + step / 2;
        const h = (c.volume / maxV) * volH;
        ctx.fillStyle =
          c.close >= c.open
            ? isDark ? 'rgba(38,166,154,0.28)' : 'rgba(5,150,105,0.28)'
            : isDark ? 'rgba(239,83,80,0.28)' : 'rgba(220,38,38,0.28)';
        ctx.fillRect(x - bodyW / 2, volTop + volH - h, bodyW, h);
      }
    }

    const drawSeries = (series: (number | null)[], color: string, width = 1.4) => {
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

    // Bollinger Bands shaded region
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
        grad.addColorStop(0, isDark ? 'rgba(41,98,255,0.28)' : 'rgba(29,78,216,0.22)');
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
      drawSeries(closes, '#2962ff', 1.8);
    }

    drawSeries(sma20, smaCol, 1.3);
    drawSeries(ema9, emaCol, 1.3);

    // Last price dashed line + label
    const last = visibleCandles[visibleCandles.length - 1];
    const lastY = Math.round(yForPrice(last.close)) + 0.5;
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = last.close >= last.open ? up : down;
    ctx.beginPath();
    ctx.moveTo(padLeft, lastY);
    ctx.lineTo(padLeft + plotW, lastY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = last.close >= last.open ? up : down;
    ctx.fillRect(padLeft + plotW, lastY - 9, padRight - 4, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(formatPrice(last.close, decimals), padLeft + plotW + 5, lastY + 4);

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
        ctx.fillStyle = isDark ? '#2a303a' : '#334155';
        ctx.fillRect(padLeft + plotW, hy - 9, padRight - 4, 18);
        ctx.fillStyle = '#f1f3f6';
        ctx.textAlign = 'left';
        ctx.fillText(formatPrice(priceForY(hoverY), decimals), padLeft + plotW + 5, hy + 4);
      } else {
        ctx.setLineDash([]);
      }
    }
  }, [visibleCandles, candleState.candles, size, theme, decimals, hoverIdx, hoverY, mode, showBB]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (visibleCandles.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - 10;
    const y = e.clientY - rect.top;
    const plotW = Math.max(100, size.width - 92);
    const idx = Math.floor((x / plotW) * visibleCandles.length);
    setHoverY(y);
    if (idx >= 0 && idx < visibleCandles.length) {
      setHoverIdx(idx);
    } else {
      setHoverIdx(null);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const delta = e.deltaY > 0 ? 15 : -15;
    setBarCount((n) => Math.max(40, Math.min(240, n + delta)));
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
              <span className="legend-ma-sma">SMA20</span>
              <span className="legend-ma-ema">EMA9</span>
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
          <button
            type="button"
            className={`fb-btn ${showBB ? 'active' : ''}`}
            onClick={() => setShowBB((v) => !v)}
            title="Toggle Bollinger Bands (20, 2)"
          >
            BB
          </button>
          <span className="fb-zoom-label mono" title="Scroll wheel to zoom">{barCount}b</span>
        </div>
      </div>

      <div ref={wrapRef} className="fallback-canvas-area">
        <canvas
          ref={canvasRef}
          className="fallback-canvas"
          onMouseMove={handleMouseMove}
          onMouseLeave={() => {
            setHoverIdx(null);
            setHoverY(null);
          }}
          onWheel={handleWheel}
        />
      </div>
    </div>
  );
};
