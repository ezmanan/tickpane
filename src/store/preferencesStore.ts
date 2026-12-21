import { DEFAULT_SYMBOLS } from '../config/symbols';
import type {
  AlertCondition,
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
import { clearPreferences, getDefaultPreferences, loadPreferences, sanitizePreferences, savePreferences } from '../utils/storage';

type Listener = () => void;

class PreferencesStore {
  private state: UserPreferences = loadPreferences();
  private listeners = new Set<Listener>();

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): UserPreferences => this.state;

  private commit(next: UserPreferences) {
    this.state = next;
    savePreferences(next);
    this.listeners.forEach((fn) => fn());
  }

  patch(partial: Partial<UserPreferences>) {
    this.commit({ ...this.state, ...partial });
  }

  setTheme(theme: ThemeMode) {
    if (this.state.theme === theme) return;
    this.patch({ theme });
  }

  setActiveSymbol(activeSymbol: string) {
    const nextRecent = [
      activeSymbol,
      ...this.state.recentSymbols.filter((s) => s !== activeSymbol),
    ].slice(0, 8);
    if (this.state.activeSymbol === activeSymbol) {
      if (this.state.recentSymbols[0] !== activeSymbol) {
        this.patch({ recentSymbols: nextRecent });
      }
      return;
    }
    this.patch({ activeSymbol, recentSymbols: nextRecent });
  }

  importPreferences(rawJson: string): { ok: true } | { ok: false; error: string } {
    try {
      const parsed = JSON.parse(rawJson);
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, error: 'Invalid preferences JSON object.' };
      }
      const clean = sanitizePreferences(parsed);
      this.commit(clean);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Failed to parse JSON.' };
    }
  }

  setInterval(interval: TimeframeValue) {
    if (this.state.interval === interval) return;
    this.patch({ interval });
  }

  setChartStyle(chartStyle: ChartStyleValue) {
    if (this.state.chartStyle === chartStyle) return;
    this.patch({ chartStyle });
  }

  toggleStudy(id: StudyId) {
    const exists = this.state.studies.includes(id);
    const studies = exists
      ? this.state.studies.filter((s) => s !== id)
      : [...this.state.studies, id];
    this.patch({
      studies,
      showVolume: id === 'VOL' ? !exists : this.state.showVolume,
    });
  }

  setStudies(studies: StudyId[]) {
    this.patch({
      studies,
      showVolume: studies.includes('VOL'),
    });
  }

  toggleFavorite(tvSymbol: string) {
    const exists = this.state.favorites.includes(tvSymbol);
    const favorites = exists
      ? this.state.favorites.filter((s) => s !== tvSymbol)
      : [...this.state.favorites, tvSymbol];
    this.patch({ favorites });
  }

  addToWatchlist(symbolOrId: string | MarketSymbol) {
    if (typeof symbolOrId === 'string') {
      if (this.state.watchlist.includes(symbolOrId)) return;
      this.patch({ watchlist: [...this.state.watchlist, symbolOrId] });
      return;
    }

    const existsInDefaults = DEFAULT_SYMBOLS.some((s) => s.tvSymbol === symbolOrId.tvSymbol);
    const existsInCustom = this.state.customSymbols.some((s) => s.tvSymbol === symbolOrId.tvSymbol);
    const customSymbols =
      !existsInDefaults && !existsInCustom
        ? [...this.state.customSymbols, symbolOrId]
        : this.state.customSymbols;
    const watchlist = this.state.watchlist.includes(symbolOrId.tvSymbol)
      ? this.state.watchlist
      : [...this.state.watchlist, symbolOrId.tvSymbol];
    this.patch({ customSymbols, watchlist });
  }

  removeFromWatchlist(tvSymbol: string) {
    this.patch({
      watchlist: this.state.watchlist.filter((s) => s !== tvSymbol),
      favorites: this.state.favorites.filter((s) => s !== tvSymbol),
    });
  }

  addSavedLevel(tvSymbol: string, price: number, kind: LevelKind, label: string) {
    const level: SavedLevel = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      tvSymbol,
      price,
      kind,
      label: label.trim() || `${kind.toUpperCase()} level`,
      createdAt: Date.now(),
    };
    this.patch({ savedLevels: [level, ...this.state.savedLevels] });
  }

  removeSavedLevel(id: string) {
    this.patch({ savedLevels: this.state.savedLevels.filter((l) => l.id !== id) });
  }

  addPriceAlert(tvSymbol: string, condition: AlertCondition, targetPrice: number, note: string) {
    const alert: PriceAlert = {
      id: `al-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      tvSymbol,
      condition,
      targetPrice,
      note: note.trim().slice(0, 60),
      active: true,
      triggeredAt: null,
      createdAt: Date.now(),
    };
    this.patch({ priceAlerts: [alert, ...this.state.priceAlerts].slice(0, 100) });
  }

  triggerPriceAlert(id: string, triggeredAt = Date.now()) {
    let changed = false;
    const priceAlerts = this.state.priceAlerts.map((a) => {
      if (a.id === id && a.active) {
        changed = true;
        return { ...a, active: false, triggeredAt };
      }
      return a;
    });
    if (changed) this.patch({ priceAlerts });
  }

  rearmPriceAlert(id: string) {
    const priceAlerts = this.state.priceAlerts.map((a) =>
      a.id === id ? { ...a, active: true, triggeredAt: null } : a,
    );
    this.patch({ priceAlerts });
  }

  removePriceAlert(id: string) {
    this.patch({ priceAlerts: this.state.priceAlerts.filter((a) => a.id !== id) });
  }

  clearTriggeredAlerts() {
    this.patch({ priceAlerts: this.state.priceAlerts.filter((a) => a.active) });
  }

  resetAll() {
    clearPreferences();
    this.commit(getDefaultPreferences());
  }

  getAllSymbols(): MarketSymbol[] {
    return [...DEFAULT_SYMBOLS, ...this.state.customSymbols];
  }

  findSymbol(tvSymbol: string): MarketSymbol | undefined {
    return (
      DEFAULT_SYMBOLS.find((s) => s.tvSymbol === tvSymbol) ??
      this.state.customSymbols.find((s) => s.tvSymbol === tvSymbol)
    );
  }
}

export const preferencesStore = new PreferencesStore();
