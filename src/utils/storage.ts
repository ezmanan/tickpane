import { CHART_STYLES, STUDIES, TIMEFRAMES, TIMEZONES } from '../config/chartConfig';
import { DEFAULT_FAVORITES, DEFAULT_WATCHLIST } from '../config/symbols';
import type {
  AlertCondition,
  AssetClass,
  ChartStyleValue,
  LevelKind,
  MarketSymbol,
  PriceAlert,
  SavedLevel,
  StudyId,
  ThemeMode,
  TimeframeValue,
  UserPreferences,
} from '../types/market';

export const STORAGE_KEY = 'tickpane_preferences_v1';
export const LEGACY_STORAGE_KEY = 'apexterm_preferences_v1';
export const PREFS_VERSION = 1;

const VALID_INTERVALS = new Set<string>(TIMEFRAMES.map((t) => t.value));
const VALID_STYLES = new Set<string>(CHART_STYLES.map((c) => c.value));
const VALID_STUDIES = new Set<string>(STUDIES.map((s) => s.id));
const VALID_TIMEZONES = new Set<string>(TIMEZONES.map((z) => z.value));
const VALID_ASSET_CLASSES = new Set<string>(['crypto', 'stocks', 'forex', 'indices', 'commodities']);
const VALID_LEVEL_KINDS = new Set<string>(['support', 'resistance', 'target', 'note']);
const TV_SYMBOL_RE = /^[A-Z0-9._-]+(:[A-Z0-9._/-]+)?$/;
const BINANCE_SYMBOL_RE = /^[A-Z0-9]{3,24}$/;

export function getDefaultPreferences(): UserPreferences {
  return {
    version: PREFS_VERSION,
    theme: 'dark',
    activeSymbol: 'BINANCE:BTCUSDT',
    interval: '15',
    chartStyle: '1',
    timezone: 'Etc/UTC',
    studies: ['VOL', 'EMA'],
    showVolume: true,
    hideSideToolbar: false,
    hideTopToolbar: false,
    protectDrawings: false,
    alertSoundEnabled: true,
    pollIntervalMs: 5000,
    sidePanelOpen: true,
    sidePanelWidth: 308,
    watchlistShowVol: false,
    bottomPanelOpen: true,
    bottomPanelHeight: 224,
    watchlist: [...DEFAULT_WATCHLIST],
    favorites: [...DEFAULT_FAVORITES],
    recentSymbols: ['BINANCE:BTCUSDT'],
    customSymbols: [],
    savedLevels: [],
    priceAlerts: [],
  };
}

function isSafeTvSymbol(val: unknown): val is string {
  return typeof val === 'string' && val.length >= 1 && val.length <= 32 && TV_SYMBOL_RE.test(val);
}

function sanitizeCustomSymbols(input: unknown): MarketSymbol[] {
  if (!Array.isArray(input)) return [];
  const out: MarketSymbol[] = [];
  const seen = new Set<string>();
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const obj = raw as Record<string, unknown>;
    const tvSymbol = typeof obj.tvSymbol === 'string' ? obj.tvSymbol.trim().toUpperCase() : '';
    if (!isSafeTvSymbol(tvSymbol) || seen.has(tvSymbol)) continue;
    const display = typeof obj.display === 'string' && obj.display.trim() ? obj.display.trim().slice(0, 24) : tvSymbol;
    const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 64) : tvSymbol;
    const exchange = typeof obj.exchange === 'string' && /^[A-Z0-9._-]{1,16}$/.test(obj.exchange.trim().toUpperCase())
      ? obj.exchange.trim().toUpperCase()
      : 'CUSTOM';
    const assetClass: AssetClass =
      typeof obj.assetClass === 'string' && VALID_ASSET_CLASSES.has(obj.assetClass)
        ? (obj.assetClass as AssetClass)
        : 'crypto';
    const binanceSymbol =
      typeof obj.binanceSymbol === 'string' && BINANCE_SYMBOL_RE.test(obj.binanceSymbol.trim().toUpperCase())
        ? obj.binanceSymbol.trim().toUpperCase()
        : undefined;
    const quote = typeof obj.quote === 'string' ? obj.quote.trim().slice(0, 8) : 'USD';
    const decimals =
      typeof obj.decimals === 'number' && Number.isInteger(obj.decimals)
        ? Math.max(0, Math.min(8, obj.decimals))
        : 2;
    seen.add(tvSymbol);
    out.push({ tvSymbol, display, name, exchange, assetClass, binanceSymbol, quote, decimals, custom: true });
    if (out.length >= 100) break;
  }
  return out;
}

function sanitizeSavedLevels(input: unknown): SavedLevel[] {
  if (!Array.isArray(input)) return [];
  const out: SavedLevel[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const obj = raw as Record<string, unknown>;
    const tvSymbol = typeof obj.tvSymbol === 'string' ? obj.tvSymbol.trim().toUpperCase() : '';
    if (!isSafeTvSymbol(tvSymbol)) continue;
    const price = Number(obj.price);
    if (!Number.isFinite(price) || price <= 0) continue;
    const kind: LevelKind =
      typeof obj.kind === 'string' && VALID_LEVEL_KINDS.has(obj.kind)
        ? (obj.kind as LevelKind)
        : 'note';
    const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim().slice(0, 48) : `${Date.now()}-${out.length}`;
    const label = typeof obj.label === 'string' ? obj.label.trim().slice(0, 60) : `${kind.toUpperCase()} level`;
    const createdAt =
      typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt) && obj.createdAt > 0
        ? obj.createdAt
        : Date.now();
    out.push({ id, tvSymbol, price, kind, label, createdAt });
    if (out.length >= 250) break;
  }
  return out;
}

function sanitizePriceAlerts(input: unknown): PriceAlert[] {
  if (!Array.isArray(input)) return [];
  const out: PriceAlert[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const obj = raw as Record<string, unknown>;
    const tvSymbol = typeof obj.tvSymbol === 'string' ? obj.tvSymbol.trim().toUpperCase() : '';
    if (!isSafeTvSymbol(tvSymbol)) continue;
    const targetPrice = Number(obj.targetPrice);
    if (!Number.isFinite(targetPrice) || targetPrice <= 0) continue;
    const condition: AlertCondition = obj.condition === 'below' ? 'below' : 'above';
    const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim().slice(0, 48) : `${Date.now()}-${out.length}`;
    const note = typeof obj.note === 'string' ? obj.note.trim().slice(0, 60) : '';
    const active = typeof obj.active === 'boolean' ? obj.active : true;
    const triggeredAt =
      typeof obj.triggeredAt === 'number' && Number.isFinite(obj.triggeredAt) && obj.triggeredAt > 0
        ? obj.triggeredAt
        : null;
    const createdAt =
      typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt) && obj.createdAt > 0
        ? obj.createdAt
        : Date.now();
    out.push({ id, tvSymbol, condition, targetPrice, note, active, triggeredAt, createdAt });
    if (out.length >= 100) break;
  }
  return out;
}

/**
 * Strictly allow-list every persisted/imported field (no object spread of untrusted keys).
 */
export function sanitizePreferences(raw: unknown): UserPreferences {
  const defaults = getDefaultPreferences();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return defaults;
  const parsed = raw as Record<string, unknown>;

  const theme: ThemeMode = parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : defaults.theme;
  const rawActive = typeof parsed.activeSymbol === 'string' ? parsed.activeSymbol.trim().toUpperCase() : '';
  const activeSymbol = isSafeTvSymbol(rawActive) ? rawActive : defaults.activeSymbol;
  const interval: TimeframeValue =
    typeof parsed.interval === 'string' && VALID_INTERVALS.has(parsed.interval)
      ? (parsed.interval as TimeframeValue)
      : defaults.interval;
  const chartStyle: ChartStyleValue =
    typeof parsed.chartStyle === 'string' && VALID_STYLES.has(parsed.chartStyle)
      ? (parsed.chartStyle as ChartStyleValue)
      : defaults.chartStyle;
  const timezone =
    typeof parsed.timezone === 'string' && VALID_TIMEZONES.has(parsed.timezone)
      ? parsed.timezone
      : defaults.timezone;
  const studies = Array.isArray(parsed.studies)
    ? Array.from(new Set(parsed.studies.filter((s): s is StudyId => typeof s === 'string' && VALID_STUDIES.has(s))))
    : defaults.studies;
  const watchlistRaw = Array.isArray(parsed.watchlist)
    ? Array.from(new Set(parsed.watchlist.map((s) => (typeof s === 'string' ? s.trim().toUpperCase() : '')).filter(isSafeTvSymbol))).slice(0, 120)
    : [];
  const favorites = Array.isArray(parsed.favorites)
    ? Array.from(new Set(parsed.favorites.map((s) => (typeof s === 'string' ? s.trim().toUpperCase() : '')).filter(isSafeTvSymbol))).slice(0, 120)
    : defaults.favorites;
  const recentSymbols = Array.isArray(parsed.recentSymbols)
    ? Array.from(new Set(parsed.recentSymbols.map((s) => (typeof s === 'string' ? s.trim().toUpperCase() : '')).filter(isSafeTvSymbol))).slice(0, 8)
    : defaults.recentSymbols;

  return {
    version: PREFS_VERSION,
    theme,
    activeSymbol,
    interval,
    chartStyle,
    timezone,
    studies,
    showVolume: typeof parsed.showVolume === 'boolean' ? parsed.showVolume : studies.includes('VOL'),
    hideSideToolbar: typeof parsed.hideSideToolbar === 'boolean' ? parsed.hideSideToolbar : defaults.hideSideToolbar,
    hideTopToolbar: typeof parsed.hideTopToolbar === 'boolean' ? parsed.hideTopToolbar : defaults.hideTopToolbar,
    protectDrawings: typeof parsed.protectDrawings === 'boolean' ? parsed.protectDrawings : defaults.protectDrawings,
    alertSoundEnabled: typeof parsed.alertSoundEnabled === 'boolean' ? parsed.alertSoundEnabled : defaults.alertSoundEnabled,
    pollIntervalMs:
      typeof parsed.pollIntervalMs === 'number' && [0, 5000, 10000, 30000].includes(parsed.pollIntervalMs)
        ? parsed.pollIntervalMs
        : defaults.pollIntervalMs,
    sidePanelOpen: typeof parsed.sidePanelOpen === 'boolean' ? parsed.sidePanelOpen : defaults.sidePanelOpen,
    sidePanelWidth:
      typeof parsed.sidePanelWidth === 'number' && Number.isFinite(parsed.sidePanelWidth)
        ? Math.max(256, Math.min(440, Math.round(parsed.sidePanelWidth)))
        : defaults.sidePanelWidth,
    watchlistShowVol: typeof parsed.watchlistShowVol === 'boolean' ? parsed.watchlistShowVol : defaults.watchlistShowVol,
    bottomPanelOpen: typeof parsed.bottomPanelOpen === 'boolean' ? parsed.bottomPanelOpen : defaults.bottomPanelOpen,
    bottomPanelHeight:
      typeof parsed.bottomPanelHeight === 'number' && Number.isFinite(parsed.bottomPanelHeight)
        ? Math.max(120, Math.min(520, Math.round(parsed.bottomPanelHeight)))
        : defaults.bottomPanelHeight,
    watchlist: watchlistRaw.length > 0 ? watchlistRaw : defaults.watchlist,
    favorites,
    recentSymbols,
    customSymbols: sanitizeCustomSymbols(parsed.customSymbols),
    savedLevels: sanitizeSavedLevels(parsed.savedLevels),
    priceAlerts: sanitizePriceAlerts(parsed.priceAlerts),
  };
}

export function loadPreferences(): UserPreferences {
  const defaults = getDefaultPreferences();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return sanitizePreferences(JSON.parse(raw));
    // Seamless one-time migration from legacy ApexTerm localStorage key
    const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!legacy) return defaults;
    const migrated = sanitizePreferences(JSON.parse(legacy));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    return migrated;
  } catch {
    return defaults;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota/privacy-mode errors gracefully
  }
}

export function clearPreferences(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
