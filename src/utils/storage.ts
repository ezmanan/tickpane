import { DEFAULT_FAVORITES, DEFAULT_WATCHLIST } from '../config/symbols';
import type { UserPreferences } from '../types/market';

export const STORAGE_KEY = 'apexterm_preferences_v1';
export const PREFS_VERSION = 1;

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
    pollIntervalMs: 5000,
    sidePanelOpen: true,
    bottomPanelOpen: true,
    bottomPanelHeight: 220,
    watchlist: [...DEFAULT_WATCHLIST],
    favorites: [...DEFAULT_FAVORITES],
    customSymbols: [],
    savedLevels: [],
  };
}

export function loadPreferences(): UserPreferences {
  const defaults = getDefaultPreferences();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    if (!parsed || typeof parsed !== 'object') return defaults;

    return {
      ...defaults,
      ...parsed,
      version: PREFS_VERSION,
      watchlist: Array.isArray(parsed.watchlist) && parsed.watchlist.length > 0
        ? parsed.watchlist.filter((s): s is string => typeof s === 'string')
        : defaults.watchlist,
      favorites: Array.isArray(parsed.favorites)
        ? parsed.favorites.filter((s): s is string => typeof s === 'string')
        : defaults.favorites,
      studies: Array.isArray(parsed.studies) ? parsed.studies : defaults.studies,
      customSymbols: Array.isArray(parsed.customSymbols) ? parsed.customSymbols : [],
      savedLevels: Array.isArray(parsed.savedLevels) ? parsed.savedLevels : [],
      bottomPanelHeight:
        typeof parsed.bottomPanelHeight === 'number'
          ? Math.max(120, Math.min(520, parsed.bottomPanelHeight))
          : defaults.bottomPanelHeight,
      pollIntervalMs:
        typeof parsed.pollIntervalMs === 'number' && [0, 5000, 10000, 30000].includes(parsed.pollIntervalMs)
          ? parsed.pollIntervalMs
          : defaults.pollIntervalMs,
    };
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
  } catch {
    // Ignore
  }
}
