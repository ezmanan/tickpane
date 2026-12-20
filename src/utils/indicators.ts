import type { Candle, IndicatorSnapshot, TimeframeValue } from '../types/market';

export function computeSMA(values: number[], period: number): number | null {
  if (values.length < period || period <= 0) return null;
  let sum = 0;
  for (let i = values.length - period; i < values.length; i++) {
    sum += values[i];
  }
  return sum / period;
}

export function computeSMASeries(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < period || period <= 0) return out;
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    if (i >= period - 1) out[i] = sum / period;
  }
  return out;
}

export function computeEMASeries(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < period || period <= 0) return out;
  const k = 2 / (period + 1);
  let sum = 0;
  for (let i = 0; i < period; i++) sum += values[i];
  let ema = sum / period;
  out[period - 1] = ema;
  for (let i = period; i < values.length; i++) {
    ema = values[i] * k + ema * (1 - k);
    out[i] = ema;
  }
  return out;
}

export function computeEMA(values: number[], period: number): number | null {
  const series = computeEMASeries(values, period);
  return series.length > 0 ? series[series.length - 1] : null;
}

/** Wilder's smoothed RSI */
export function computeRSI(closes: number[], period = 14): number | null {
  if (closes.length <= period) return null;
  let gainSum = 0;
  let lossSum = 0;
  for (let i = 1; i <= period; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gainSum += diff;
    else lossSum += -diff;
  }
  let avgGain = gainSum / period;
  let avgLoss = lossSum / period;

  for (let i = period + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
  }

  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

export function computeMACD(
  closes: number[],
  fast = 12,
  slow = 26,
  signalPeriod = 9,
): { line: number; signal: number; histogram: number } | null {
  if (closes.length < slow + signalPeriod) return null;
  const emaFast = computeEMASeries(closes, fast);
  const emaSlow = computeEMASeries(closes, slow);
  const macdSeries: number[] = [];
  for (let i = 0; i < closes.length; i++) {
    const f = emaFast[i];
    const s = emaSlow[i];
    if (f !== null && s !== null) {
      macdSeries.push(f - s);
    }
  }
  if (macdSeries.length < signalPeriod) return null;
  const signal = computeEMA(macdSeries, signalPeriod);
  const line = macdSeries[macdSeries.length - 1];
  if (signal === null) return null;
  return { line, signal, histogram: line - signal };
}

export function computeBollinger(
  closes: number[],
  period = 20,
  mult = 2,
): { upper: number; middle: number; lower: number; percentB: number; bandwidth: number } | null {
  if (closes.length < period) return null;
  const slice = closes.slice(-period);
  const mean = slice.reduce((acc, v) => acc + v, 0) / period;
  const variance = slice.reduce((acc, v) => acc + (v - mean) ** 2, 0) / period;
  const stdDev = Math.sqrt(variance);
  const upper = mean + mult * stdDev;
  const lower = mean - mult * stdDev;
  const last = closes[closes.length - 1];
  const range = upper - lower;
  return {
    upper,
    middle: mean,
    lower,
    percentB: range > 0 ? (last - lower) / range : 0.5,
    bandwidth: mean > 0 ? (range / mean) * 100 : 0,
  };
}

/** Session-anchored VWAP over available candles (uses UTC day boundary for intraday, else full window). */
export function computeVWAP(candles: Candle[], interval: TimeframeValue): number | null {
  if (candles.length === 0) return null;
  let startIdx = 0;
  const isIntraday = ['1', '3', '5', '15', '30', '60', '120', '240'].includes(interval);
  if (isIntraday) {
    const lastDate = new Date(candles[candles.length - 1].time);
    const utcDayStart = Date.UTC(lastDate.getUTCFullYear(), lastDate.getUTCMonth(), lastDate.getUTCDate());
    const idx = candles.findIndex((c) => c.time >= utcDayStart);
    if (idx >= 0) startIdx = idx;
  }

  let cumPV = 0;
  let cumVol = 0;
  for (let i = startIdx; i < candles.length; i++) {
    const c = candles[i];
    const typical = (c.high + c.low + c.close) / 3;
    cumPV += typical * c.volume;
    cumVol += c.volume;
  }
  return cumVol > 0 ? cumPV / cumVol : null;
}

/** Wilder's Average True Range (ATR) */
export function computeATR(candles: Candle[], period = 14): number | null {
  if (candles.length <= period || period <= 0) return null;
  const trs: number[] = [];
  for (let i = 1; i < candles.length; i++) {
    const c = candles[i];
    const prevClose = candles[i - 1].close;
    const tr = Math.max(
      c.high - c.low,
      Math.abs(c.high - prevClose),
      Math.abs(c.low - prevClose),
    );
    trs.push(tr);
  }
  if (trs.length < period) return null;
  let atr = trs.slice(0, period).reduce((acc, v) => acc + v, 0) / period;
  for (let i = period; i < trs.length; i++) {
    atr = (atr * (period - 1) + trs[i]) / period;
  }
  return atr;
}

/** Stochastic RSI %K (smoothed with 3-bar SMA). */
export function computeStochRSIK(
  closes: number[],
  rsiPeriod = 14,
  stochPeriod = 14,
  smoothK = 3,
): number | null {
  const needed = rsiPeriod + stochPeriod + smoothK;
  if (closes.length < needed) return null;

  const rsiSeries: number[] = [];
  let gainSum = 0;
  let lossSum = 0;
  for (let i = 1; i <= rsiPeriod; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gainSum += diff;
    else lossSum += -diff;
  }
  let avgGain = gainSum / rsiPeriod;
  let avgLoss = lossSum / rsiPeriod;
  rsiSeries.push(avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss));

  for (let i = rsiPeriod + 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    avgGain = (avgGain * (rsiPeriod - 1) + (diff > 0 ? diff : 0)) / rsiPeriod;
    avgLoss = (avgLoss * (rsiPeriod - 1) + (diff < 0 ? -diff : 0)) / rsiPeriod;
    rsiSeries.push(avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss));
  }

  if (rsiSeries.length < stochPeriod + smoothK - 1) return null;
  const rawK: number[] = [];
  for (let i = stochPeriod - 1; i < rsiSeries.length; i++) {
    const windowSlice = rsiSeries.slice(i - stochPeriod + 1, i + 1);
    const lo = Math.min(...windowSlice);
    const hi = Math.max(...windowSlice);
    rawK.push(hi > lo ? ((rsiSeries[i] - lo) / (hi - lo)) * 100 : 50);
  }
  return computeSMA(rawK, smoothK);
}

export function computeIndicatorSnapshot(
  symbol: string,
  interval: TimeframeValue,
  candles: Candle[],
): IndicatorSnapshot | null {
  if (candles.length < 2) return null;
  const closes = candles.map((c) => c.close);
  const volumes = candles.map((c) => c.volume);
  const volAvg20 = computeSMA(volumes.slice(0, -1), 20) ?? computeSMA(volumes, 20);
  const volCurrent = volumes[volumes.length - 1];

  return {
    symbol,
    interval,
    candleCount: candles.length,
    lastClose: closes[closes.length - 1],
    computedAt: Date.now(),
    sma20: computeSMA(closes, 20),
    sma50: computeSMA(closes, 50),
    sma200: computeSMA(closes, 200),
    ema9: computeEMA(closes, 9),
    ema21: computeEMA(closes, 21),
    ema50: computeEMA(closes, 50),
    rsi14: computeRSI(closes, 14),
    macd: computeMACD(closes, 12, 26, 9),
    bollinger: computeBollinger(closes, 20, 2),
    vwap: computeVWAP(candles, interval),
    atr14: computeATR(candles, 14),
    stochRsiK: computeStochRSIK(closes, 14, 14, 3),
    volumeCurrent: volCurrent,
    volumeAvg20: volAvg20,
    volumeRatio: volAvg20 && volAvg20 > 0 ? volCurrent / volAvg20 : null,
  };
}
