import type { ChartStyleValue, StudyId, TimeframeValue } from '../types/market';

export interface TimeframeOption {
  value: TimeframeValue;
  label: string;
  shortLabel: string;
  binanceInterval: string;
}

export const TIMEFRAMES: TimeframeOption[] = [
  { value: '1', label: '1 Minute', shortLabel: '1m', binanceInterval: '1m' },
  { value: '3', label: '3 Minutes', shortLabel: '3m', binanceInterval: '3m' },
  { value: '5', label: '5 Minutes', shortLabel: '5m', binanceInterval: '5m' },
  { value: '15', label: '15 Minutes', shortLabel: '15m', binanceInterval: '15m' },
  { value: '30', label: '30 Minutes', shortLabel: '30m', binanceInterval: '30m' },
  { value: '60', label: '1 Hour', shortLabel: '1H', binanceInterval: '1h' },
  { value: '120', label: '2 Hours', shortLabel: '2H', binanceInterval: '2h' },
  { value: '240', label: '4 Hours', shortLabel: '4H', binanceInterval: '4h' },
  { value: 'D', label: '1 Day', shortLabel: '1D', binanceInterval: '1d' },
  { value: 'W', label: '1 Week', shortLabel: '1W', binanceInterval: '1w' },
  { value: 'M', label: '1 Month', shortLabel: '1M', binanceInterval: '1M' },
];

export const TIMEFRAME_MAP: Record<TimeframeValue, TimeframeOption> = Object.fromEntries(
  TIMEFRAMES.map((tf) => [tf.value, tf]),
) as Record<TimeframeValue, TimeframeOption>;

export interface ChartStyleOption {
  value: ChartStyleValue;
  label: string;
  shortLabel: string;
}

export const CHART_STYLES: ChartStyleOption[] = [
  { value: '1', label: 'Candles', shortLabel: 'Candles' },
  { value: '9', label: 'Hollow Candles', shortLabel: 'Hollow' },
  { value: '0', label: 'Bars (OHLC)', shortLabel: 'Bars' },
  { value: '2', label: 'Line', shortLabel: 'Line' },
  { value: '3', label: 'Area', shortLabel: 'Area' },
  { value: '8', label: 'Heikin Ashi', shortLabel: 'HA' },
  { value: '10', label: 'Baseline', shortLabel: 'Base' },
];

export interface StudyDefinition {
  id: StudyId;
  label: string;
  shortLabel: string;
  tvStudyId: string;
  description: string;
  category: 'trend' | 'momentum' | 'volatility' | 'volume';
}

export const STUDIES: StudyDefinition[] = [
  {
    id: 'SMA',
    label: 'Simple Moving Average',
    shortLabel: 'SMA',
    tvStudyId: 'MASimple@tv-basicstudies',
    description: 'Simple moving average overlay (add multiple periods inside TV chart)',
    category: 'trend',
  },
  {
    id: 'EMA',
    label: 'Exponential Moving Average',
    shortLabel: 'EMA',
    tvStudyId: 'MAExp@tv-basicstudies',
    description: 'Exponential moving average weighted toward recent price action',
    category: 'trend',
  },
  {
    id: 'RSI',
    label: 'Relative Strength Index',
    shortLabel: 'RSI',
    tvStudyId: 'RSI@tv-basicstudies',
    description: 'Momentum oscillator measuring speed and change of price movements (14)',
    category: 'momentum',
  },
  {
    id: 'MACD',
    label: 'MACD',
    shortLabel: 'MACD',
    tvStudyId: 'MACD@tv-basicstudies',
    description: 'Moving Average Convergence Divergence (12, 26, 9)',
    category: 'momentum',
  },
  {
    id: 'BB',
    label: 'Bollinger Bands',
    shortLabel: 'BB',
    tvStudyId: 'BB@tv-basicstudies',
    description: 'Volatility bands placed 2 standard deviations around SMA 20',
    category: 'volatility',
  },
  {
    id: 'VWAP',
    label: 'VWAP',
    shortLabel: 'VWAP',
    tvStudyId: 'VWAP@tv-basicstudies',
    description: 'Volume-Weighted Average Price anchored to session',
    category: 'volume',
  },
  {
    id: 'VOL',
    label: 'Volume',
    shortLabel: 'VOL',
    tvStudyId: 'Volume@tv-basicstudies',
    description: 'Bar trading volume histogram',
    category: 'volume',
  },
];

export const STUDY_MAP: Record<StudyId, StudyDefinition> = Object.fromEntries(
  STUDIES.map((s) => [s.id, s]),
) as Record<StudyId, StudyDefinition>;

export const TIMEZONES: { value: string; label: string }[] = [
  { value: 'Etc/UTC', label: 'UTC' },
  { value: 'America/New_York', label: 'New York (EST/EDT)' },
  { value: 'America/Chicago', label: 'Chicago (CST/CDT)' },
  { value: 'Europe/London', label: 'London (GMT/BST)' },
  { value: 'Europe/Berlin', label: 'Frankfurt (CET/CEST)' },
  { value: 'Asia/Dubai', label: 'Dubai (GST)' },
  { value: 'Asia/Kolkata', label: 'Mumbai / Kolkata (IST)' },
  { value: 'Asia/Singapore', label: 'Singapore (SGT)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Asia/Hong_Kong', label: 'Hong Kong (HKT)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEST/AEDT)' },
];

export const POLL_INTERVAL_OPTIONS = [
  { value: 5000, label: '5 seconds (default)' },
  { value: 10000, label: '10 seconds' },
  { value: 30000, label: '30 seconds' },
  { value: 0, label: 'Disabled (WS only)' },
];

export const DRAWING_TOOLS_GUIDE: { group: string; tools: string[] }[] = [
  { group: 'Lines & Channels', tools: ['Trend Line', 'Horizontal Line', 'Vertical Line', 'Ray', 'Parallel Channel'] },
  { group: 'Fibonacci & Gann', tools: ['Fib Retracement', 'Trend-Based Fib Extension'] },
  { group: 'Shapes & Zones', tools: ['Rectangle (S/R Zones)', 'Circle', 'Brush', 'Highlighter'] },
  { group: 'Measure & Forecast', tools: ['Price Range', 'Date Range', 'Long / Short Position', 'Ruler (Shift+Click)'] },
  { group: 'Annotation', tools: ['Text', 'Anchored Text', 'Callout', 'Price Label'] },
];
