import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  ArrowDownUp,
  BarChart3,
  Bell,
  Info,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { DRAWING_TOOLS_GUIDE } from '../config/chartConfig';
import { ASSET_CLASS_LABELS } from '../config/symbols';
import { demoTradeStore } from '../store/demoTradeStore';
import { marketStore } from '../store/marketStore';
import { telemetryStore } from '../store/telemetryStore';
import type { AlertCondition, LevelKind, MarketSymbol, PriceAlert, SavedLevel } from '../types/market';
import { formatClockTime, formatCompactVolume, formatPercent, formatPrice } from '../utils/format';
import { DemoTradeTicket } from './DemoTradeTicket';

export type SidePanelTab = 'watchlist' | 'trade' | 'levels' | 'alerts' | 'info';

interface WatchlistPanelProps {
  symbols: MarketSymbol[];
  watchlist: string[];
  favorites: string[];
  activeSymbol: MarketSymbol;
  savedLevels: SavedLevel[];
  priceAlerts: PriceAlert[];
  width: number;
  showVolume: boolean;
  requestedTab?: { tab: SidePanelTab; nonce: number } | null;
  onChangeWidth: (width: number) => void;
  onToggleShowVolume: () => void;
  onSelectSymbol: (symbol: MarketSymbol) => void;
  onToggleFavorite: (tvSymbol: string) => void;
  onRemoveFromWatchlist: (tvSymbol: string) => void;
  onOpenSearch: () => void;
  onAddLevel: (tvSymbol: string, price: number, kind: LevelKind, label: string) => void;
  onRemoveLevel: (id: string) => void;
  onAddAlert: (tvSymbol: string, condition: AlertCondition, targetPrice: number, note: string) => void;
  onRearmAlert: (id: string) => void;
  onRemoveAlert: (id: string) => void;
  onClearTriggeredAlerts: () => void;
  onCloseMobile?: () => void;
}

/**
 * Isolated Watchlist Row: only re-renders when its own symbol's quote updates.
 */
const WatchlistRow: React.FC<{
  symbol: MarketSymbol;
  isActive: boolean;
  isFavorite: boolean;
  showVolume: boolean;
  onSelect: (symbol: MarketSymbol) => void;
  onToggleFav: (tvSymbol: string) => void;
  onRemove: (tvSymbol: string) => void;
}> = React.memo(({ symbol, isActive, isFavorite, showVolume, onSelect, onToggleFav, onRemove }) => {
  const quote = useSyncExternalStore(
    (cb) => marketStore.subscribeQuote(symbol.tvSymbol, cb),
    () => marketStore.getQuote(symbol.tvSymbol),
  );

  const isBinance = Boolean(symbol.binanceSymbol);
  const up = (quote?.changePercent24h ?? 0) >= 0;

  return (
    <div className={`wl-row ${isActive ? 'active' : ''}`}>
      <button
        type="button"
        className="wl-fav"
        onClick={(e) => {
          e.stopPropagation();
          onToggleFav(symbol.tvSymbol);
        }}
        title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
        aria-label={isFavorite ? `Unfavorite ${symbol.display}` : `Favorite ${symbol.display}`}
      >
        <Star
          size={11}
          fill={isFavorite ? 'currentColor' : 'none'}
          className={isFavorite ? 'text-warn' : 'text-muted'}
        />
      </button>

      <button type="button" className="wl-main" onClick={() => onSelect(symbol)}>
        <div className="wl-sym-col">
          <span className="wl-display">{symbol.display}</span>
          <span className="wl-ex">
            {symbol.exchange}
            {showVolume && quote ? ` · $${formatCompactVolume(quote.volumeQuote24h)}` : ''}
          </span>
        </div>

        <div className="wl-price-col">
          {isBinance ? (
            quote ? (
              <>
                <span className="wl-price">{formatPrice(quote.price, symbol.decimals)}</span>
                <span className={`wl-chg ${up ? 'text-up' : 'text-down'}`}>
                  {formatPercent(quote.changePercent24h)}
                </span>
              </>
            ) : (
              <span className="wl-placeholder">—</span>
            )
          ) : (
            <span className="wl-tv-only">TV Chart</span>
          )}
        </div>
      </button>

      <button
        type="button"
        className="wl-remove"
        onClick={(e) => {
          e.stopPropagation();
          onRemove(symbol.tvSymbol);
        }}
        title="Remove from watchlist"
        aria-label={`Remove ${symbol.display}`}
      >
        <X size={11} />
      </button>
    </div>
  );
});

const LevelsTab: React.FC<{
  activeSymbol: MarketSymbol;
  savedLevels: SavedLevel[];
  onAddLevel: (tvSymbol: string, price: number, kind: LevelKind, label: string) => void;
  onRemoveLevel: (id: string) => void;
}> = ({ activeSymbol, savedLevels, onAddLevel, onRemoveLevel }) => {
  const quote = useSyncExternalStore(
    (cb) => marketStore.subscribeQuote(activeSymbol.tvSymbol, cb),
    () => marketStore.getQuote(activeSymbol.tvSymbol),
  );
  const [priceInput, setPriceInput] = useState('');
  const [kind, setKind] = useState<LevelKind>('support');
  const [label, setLabel] = useState('');

  const symbolLevels = useMemo(
    () => savedLevels.filter((l) => l.tvSymbol === activeSymbol.tvSymbol).sort((a, b) => b.price - a.price),
    [savedLevels, activeSymbol.tvSymbol],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(priceInput);
    if (!Number.isFinite(num) || num <= 0) return;
    onAddLevel(activeSymbol.tvSymbol, num, kind, label);
    setPriceInput('');
    setLabel('');
  };

  return (
    <div className="levels-tab">
      <div className="panel-note">
        <strong>Local S/R &amp; Notes ({activeSymbol.display})</strong>
        <span>
          Stored in <code>localStorage</code>. Drawings created inside the free TradingView iframe
          cannot be read by JS.
        </span>
      </div>

      <form className="level-form" onSubmit={handleSubmit}>
        <div className="level-form-row">
          <input
            type="number"
            step="any"
            className="input-sm"
            placeholder={quote ? formatPrice(quote.price, activeSymbol.decimals).replace(/,/g, '') : 'Price level'}
            value={priceInput}
            onChange={(e) => setPriceInput(e.target.value)}
            aria-label="Level price"
            required
          />
          <select
            className="select-sm"
            value={kind}
            onChange={(e) => setKind(e.target.value as LevelKind)}
            aria-label="Level type"
          >
            <option value="support">Support</option>
            <option value="resistance">Resistance</option>
            <option value="target">Target</option>
            <option value="note">Note</option>
          </select>
        </div>
        <div className="level-form-row">
          <input
            type="text"
            className="input-sm"
            placeholder="Annotation (optional)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            aria-label="Level annotation"
            maxLength={60}
          />
          <button type="submit" className="btn btn-sm btn-primary">
            <Plus size={12} />
            <span>Save</span>
          </button>
        </div>
      </form>

      <div className="levels-list">
        {symbolLevels.length === 0 ? (
          <div className="empty-state">No saved levels for {activeSymbol.display} yet.</div>
        ) : (
          symbolLevels.map((lvl) => {
            const distPct = quote && quote.price > 0 ? ((lvl.price - quote.price) / quote.price) * 100 : null;
            return (
              <div key={lvl.id} className="level-item">
                <div className="level-item-top">
                  <span className={`level-kind level-kind-${lvl.kind}`}>{lvl.kind}</span>
                  <span className="level-price">{formatPrice(lvl.price, activeSymbol.decimals)}</span>
                  {distPct !== null && (
                    <span className={`level-dist ${distPct >= 0 ? 'text-up' : 'text-down'}`}>
                      {formatPercent(distPct)}
                    </span>
                  )}
                  <button
                    type="button"
                    className="wl-remove always-visible"
                    onClick={() => onRemoveLevel(lvl.id)}
                    title="Delete level"
                    aria-label="Delete level"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
                <div className="level-label">{lvl.label}</div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

const InfoTab: React.FC<{ activeSymbol: MarketSymbol }> = ({ activeSymbol }) => {
  const telemetry = useSyncExternalStore(
    telemetryStore.subscribe,
    telemetryStore.getSnapshot,
  );

  return (
    <div className="info-tab">
      <div className="info-card">
        <div className="info-card-title">Active Instrument</div>
        <div className="kv-row"><span>Symbol</span><strong className="mono">{activeSymbol.tvSymbol}</strong></div>
        <div className="kv-row"><span>Class</span><span>{ASSET_CLASS_LABELS[activeSymbol.assetClass]}</span></div>
        <div className="kv-row"><span>Exchange</span><span className="mono">{activeSymbol.exchange}</span></div>
        <div className="kv-row">
          <span>External Feed</span>
          <span>{activeSymbol.binanceSymbol ? 'Binance REST + WS' : 'TV iframe only'}</span>
        </div>
      </div>

      <div className="info-card">
        <div className="info-card-title">Iframe Stability Telemetry</div>
        <div className="kv-row"><span>Widget Mounts</span><strong className="mono text-up">{telemetry.widgetMountCount}</strong></div>
        <div className="kv-row"><span>5s Polls (total)</span><span className="mono">{telemetry.pollTickCount}</span></div>
        <div className="kv-row"><span>Polls Since Mount</span><strong className="mono">{telemetry.pollTicksSinceMount}</strong></div>
        <div className="kv-row"><span>WS Ticks Since Mount</span><span className="mono">{telemetry.wsMessagesSinceMount}</span></div>
        <div className="kv-row"><span>Last Mount</span><span className="mono">{formatClockTime(telemetry.lastMountAt)}</span></div>
        <div className="kv-row"><span>Last Reason</span><span>{telemetry.lastMountReason}</span></div>
      </div>

      <div className="info-card">
        <div className="info-card-title">Drawing Tools (Inside TV)</div>
        {DRAWING_TOOLS_GUIDE.map((g) => (
          <div key={g.group} className="guide-group">
            <div className="guide-title">{g.group}</div>
            <div className="guide-items">{g.tools.join(' · ')}</div>
          </div>
        ))}
      </div>

      <div className="info-card">
        <div className="info-card-title">About TickPane</div>
        <div className="kv-row">
          <span>Made by</span>
          <a href="https://github.com/ezmanan" target="_blank" rel="noopener noreferrer" className="credit-link">
            ezmanan (GitHub)
          </a>
        </div>
        <div className="kv-row">
          <span>Repository</span>
          <a href="https://github.com/ezmanan/tickpane" target="_blank" rel="noopener noreferrer" className="credit-link">
            ezmanan/tickpane
          </a>
        </div>
        <div className="kv-row">
          <span>Live Site</span>
          <a href="https://charts.mymn.me" target="_blank" rel="noopener noreferrer" className="credit-link">
            charts.mymn.me
          </a>
        </div>
      </div>

      <div className="info-card info-card-warn">
        <div className="info-card-title">
          <Info size={12} />
          <span>Free tv.js Widget Limitations</span>
        </div>
        <ul className="limitation-list">
          <li>
            No JS API to mutate symbol, timeframe, theme, or studies in-place without recreating
            the iframe. Routine 5s market updates <strong>never</strong> trigger recreation.
          </li>
          <li>
            User drawings inside the iframe cannot be read or saved to <code>localStorage</code>.
          </li>
          <li>
            Switching symbols via the widget&apos;s internal search does not notify the outer header.
            Use <strong>Ctrl+K</strong> or the Watchlist to keep both synchronized.
          </li>
          <li>
            External REST/WS quote feeds &amp; computed indicators cover Binance crypto pairs only.
          </li>
        </ul>
      </div>
    </div>
  );
};

const AlertsTab: React.FC<{
  symbols: MarketSymbol[];
  activeSymbol: MarketSymbol;
  priceAlerts: PriceAlert[];
  onSelectSymbol: (symbol: MarketSymbol) => void;
  onAddAlert: (tvSymbol: string, condition: AlertCondition, targetPrice: number, note: string) => void;
  onRearmAlert: (id: string) => void;
  onRemoveAlert: (id: string) => void;
  onClearTriggeredAlerts: () => void;
}> = ({
  symbols,
  activeSymbol,
  priceAlerts,
  onSelectSymbol,
  onAddAlert,
  onRearmAlert,
  onRemoveAlert,
  onClearTriggeredAlerts,
}) => {
  const quote = useSyncExternalStore(
    (cb) => marketStore.subscribeQuote(activeSymbol.tvSymbol, cb),
    () => marketStore.getQuote(activeSymbol.tvSymbol),
  );
  useSyncExternalStore(marketStore.subscribeAllQuotes, marketStore.getQuotesRevision);
  const [targetInput, setTargetInput] = useState('');
  const [condition, setCondition] = useState<AlertCondition>('above');
  const [note, setNote] = useState('');
  const [notifState, setNotifState] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission,
  );

  const symMap = useMemo(() => new Map(symbols.map((s) => [s.tvSymbol, s])), [symbols]);
  const hasTriggered = priceAlerts.some((a) => !a.active);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSymbol.binanceSymbol) return;
    const num = Number(targetInput);
    if (!Number.isFinite(num) || num <= 0) return;
    onAddAlert(activeSymbol.tvSymbol, condition, num, note);
    setTargetInput('');
    setNote('');
  };

  const requestDesktopNotifs = async () => {
    if (typeof Notification === 'undefined') return;
    try {
      const perm = await Notification.requestPermission();
      setNotifState(perm);
    } catch {
      // Ignore permission rejection
    }
  };

  return (
    <div className="levels-tab">
      <div className="panel-note">
        <strong>Local Price Alerts</strong>
        <span>
          Evaluates live Binance quotes locally in your browser (saved in <code>localStorage</code>).
          {notifState === 'default' && (
            <button type="button" className="inline-link-btn" onClick={() => void requestDesktopNotifs()}>
              Enable desktop notifications
            </button>
          )}
          {notifState === 'granted' && <span className="text-up"> · Desktop alerts ON</span>}
        </span>
      </div>

      {activeSymbol.binanceSymbol ? (
        <form className="level-form" onSubmit={handleSubmit}>
          <div className="level-form-row">
            <select
              className="select-sm"
              value={condition}
              onChange={(e) => setCondition(e.target.value as AlertCondition)}
              aria-label="Alert condition"
            >
              <option value="above">Cross ≥</option>
              <option value="below">Cross ≤</option>
            </select>
            <input
              type="number"
              step="any"
              className="input-sm"
              placeholder={quote ? formatPrice(quote.price, activeSymbol.decimals).replace(/,/g, '') : 'Target price'}
              value={targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              aria-label="Target alert price"
              required
            />
          </div>
          <div className="level-form-row">
            <input
              type="text"
              className="input-sm"
              placeholder={`${activeSymbol.display} note (optional)`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              aria-label="Alert note"
              maxLength={60}
            />
            <button type="submit" className="btn btn-sm btn-primary">
              <Bell size={12} />
              <span>Set</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="empty-state">
          Switch to a Binance crypto pair to create live local price alerts.
        </div>
      )}

      {hasTriggered && (
        <div className="alert-clear-row">
          <span className="text-muted">Triggered alerts</span>
          <button type="button" className="btn btn-xs btn-ghost" onClick={onClearTriggeredAlerts}>
            Clear triggered
          </button>
        </div>
      )}

      <div className="levels-list">
        {priceAlerts.length === 0 ? (
          <div className="empty-state">No price alerts configured yet.</div>
        ) : (
          priceAlerts.map((a) => {
            const sym = symMap.get(a.tvSymbol);
            const liveQ = marketStore.getQuote(a.tvSymbol);
            const dec = sym?.decimals ?? 2;
            const distPct = liveQ && liveQ.price > 0 ? ((a.targetPrice - liveQ.price) / liveQ.price) * 100 : null;
            return (
              <div key={a.id} className={`level-item ${a.active ? '' : 'alert-item-triggered'}`}>
                <div className="level-item-top">
                  <button
                    type="button"
                    className="alert-sym-btn mono"
                    onClick={() => sym && onSelectSymbol(sym)}
                  >
                    {sym?.display ?? a.tvSymbol}
                  </button>
                  <span className={`level-kind ${a.condition === 'above' ? 'level-kind-support' : 'level-kind-resistance'}`}>
                    {a.condition === 'above' ? '≥' : '≤'} {formatPrice(a.targetPrice, dec)}
                  </span>
                  {a.active && distPct !== null && (
                    <span className={`level-dist ${distPct >= 0 ? 'text-up' : 'text-down'}`}>
                      {formatPercent(distPct)}
                    </span>
                  )}
                  {!a.active && (
                    <button
                      type="button"
                      className="wl-remove always-visible"
                      onClick={() => onRearmAlert(a.id)}
                      title="Re-arm alert"
                      aria-label="Re-arm alert"
                    >
                      <RotateCcw size={11} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="wl-remove always-visible"
                    onClick={() => onRemoveAlert(a.id)}
                    title="Delete alert"
                    aria-label="Delete alert"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
                <div className="level-label">
                  {a.active ? (a.note || 'Watching live price') : `Triggered at ${formatClockTime(a.triggeredAt)}${a.note ? ` · ${a.note}` : ''}`}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export const WatchlistPanel: React.FC<WatchlistPanelProps> = ({
  symbols,
  watchlist,
  favorites,
  activeSymbol,
  savedLevels,
  priceAlerts,
  width,
  showVolume,
  requestedTab,
  onChangeWidth,
  onToggleShowVolume,
  onSelectSymbol,
  onToggleFavorite,
  onRemoveFromWatchlist,
  onOpenSearch,
  onAddLevel,
  onRemoveLevel,
  onAddAlert,
  onRearmAlert,
  onRemoveAlert,
  onClearTriggeredAlerts,
  onCloseMobile,
}) => {
  const [tab, setTab] = useState<SidePanelTab>('watchlist');
  const demoPosCount = useSyncExternalStore(
    demoTradeStore.subscribe,
    () => (demoTradeStore.getSnapshot().enabled ? demoTradeStore.getSnapshot().positions.length : 0),
  );

  useEffect(() => {
    if (requestedTab) setTab(requestedTab.tab);
  }, [requestedTab]);
  const [filterText, setFilterText] = useState('');
  const [showFavOnly, setShowFavOnly] = useState(false);
  const [sortKey, setSortKey] = useState<'default' | 'symbol' | 'change' | 'price'>('default');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [dragging, setDragging] = useState(false);
  const panelRef = useRef<HTMLElement | null>(null);
  const draggingRef = useRef(false);
  const currentWidthRef = useRef(width);
  const rafRef = useRef<number | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  const quotesVersion = useSyncExternalStore(
    marketStore.subscribeAllQuotes,
    () => marketStore.getAllQuotes().size,
  );

  useEffect(() => {
    currentWidthRef.current = width;
    if (!draggingRef.current && panelRef.current) {
      panelRef.current.style.setProperty('--side-w-live', `${width}px`);
    }
  }, [width]);

  useEffect(() => () => cleanupRef.current?.(), []);

  const startResize = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (window.matchMedia('(max-width: 820px)').matches) return;
    e.preventDefault();
    cleanupRef.current?.();

    const handle = e.currentTarget;
    const panel = panelRef.current;
    if (!panel) return;

    const pointerId = e.pointerId;
    const startX = e.clientX;
    const startW = panel.getBoundingClientRect().width || currentWidthRef.current;
    const maxW = Math.max(260, Math.min(440, Math.floor(window.innerWidth * 0.42)));
    let pendingW = Math.max(256, Math.min(maxW, Math.round(startW)));

    draggingRef.current = true;
    setDragging(true);
    document.documentElement.setAttribute('data-resizing', 'x');

    try {
      handle.setPointerCapture(pointerId);
    } catch {
      // Safe fallback
    }

    const applyWidth = () => {
      rafRef.current = null;
      panelRef.current?.style.setProperty('--side-w-live', `${pendingW}px`);
      currentWidthRef.current = pendingW;
    };

    const onMove = (ev: PointerEvent) => {
      if (!draggingRef.current || ev.pointerId !== pointerId) return;
      const next = Math.max(256, Math.min(maxW, Math.round(startW + (startX - ev.clientX))));
      if (next === pendingW) return;
      pendingW = next;
      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(applyWidth);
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
      panelRef.current?.style.setProperty('--side-w-live', `${pendingW}px`);
      currentWidthRef.current = pendingW;
      try {
        if (handle.hasPointerCapture(pointerId)) handle.releasePointerCapture(pointerId);
      } catch {
        // Ignore
      }
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      window.removeEventListener('blur', finish);
      cleanupRef.current = null;
      if (pendingW !== width) onChangeWidth(pendingW);
    };

    cleanupRef.current = finish;
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
    window.addEventListener('blur', finish);
  };

  const cycleSort = (key: 'symbol' | 'change' | 'price') => {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir(key === 'symbol' ? 'asc' : 'desc');
    } else if (sortDir === (key === 'symbol' ? 'asc' : 'desc')) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey('default');
    }
  };

  const watchedSymbols = useMemo(() => {
    const map = new Map(symbols.map((s) => [s.tvSymbol, s]));
    const q = filterText.trim().toLowerCase();
    const list = watchlist
      .map((id) => map.get(id))
      .filter((s): s is MarketSymbol => Boolean(s))
      .filter((s) => {
        if (showFavOnly && !favorites.includes(s.tvSymbol)) return false;
        if (!q) return true;
        return (
          s.display.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.exchange.toLowerCase().includes(q)
        );
      });
    if (sortKey === 'default') return list;
    const dir = sortDir === 'asc' ? 1 : -1;
    const val = (s: MarketSymbol): number | null => {
      const quote = marketStore.getQuote(s.tvSymbol);
      if (sortKey === 'change') return quote ? quote.changePercent24h : null;
      return quote ? quote.price : null;
    };
    return [...list].sort((a, b) => {
      if (sortKey === 'symbol') return a.display.localeCompare(b.display) * dir;
      const av = val(a);
      const bv = val(b);
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      return (av - bv) * dir;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbols, watchlist, favorites, filterText, showFavOnly, sortKey, sortDir, quotesVersion]);

  const levelCount = savedLevels.filter((l) => l.tvSymbol === activeSymbol.tvSymbol).length;
  const activeAlertCount = priceAlerts.filter((a) => a.active).length;

  return (
    <aside
      ref={panelRef}
      className={`side-panel ${dragging ? 'is-resizing' : ''}`}
      style={{ '--side-w-live': `${width}px` } as React.CSSProperties}
      aria-label="Watchlist and symbol monitor"
    >
      <div
        className={`side-resizer ${dragging ? 'dragging' : ''}`}
        onPointerDown={startResize}
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize watchlist panel"
        title="Drag to resize watchlist"
      />

      <div className="panel-tabs">
        <button
          type="button"
          className={`panel-tab ${tab === 'watchlist' ? 'active' : ''}`}
          onClick={() => setTab('watchlist')}
        >
          List ({watchlist.length})
        </button>
        <button
          type="button"
          className={`panel-tab ${tab === 'trade' ? 'active' : ''}`}
          onClick={() => setTab('trade')}
        >
          Trade{demoPosCount > 0 ? ` (${demoPosCount})` : ''}
        </button>
        <button
          type="button"
          className={`panel-tab ${tab === 'levels' ? 'active' : ''}`}
          onClick={() => setTab('levels')}
        >
          Levels{levelCount > 0 ? ` (${levelCount})` : ''}
        </button>
        <button
          type="button"
          className={`panel-tab ${tab === 'alerts' ? 'active' : ''}`}
          onClick={() => setTab('alerts')}
        >
          Alerts{activeAlertCount > 0 ? ` (${activeAlertCount})` : ''}
        </button>
        <button
          type="button"
          className={`panel-tab ${tab === 'info' ? 'active' : ''}`}
          onClick={() => setTab('info')}
        >
          Info
        </button>
        {onCloseMobile && (
          <button
            type="button"
            className="panel-close-mobile"
            onClick={onCloseMobile}
            aria-label="Close panel"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {tab === 'watchlist' && (
        <div className="watchlist-tab">
          <div className="wl-controls">
            <div className="wl-search-wrap">
              <Search size={11} className="text-muted" />
              <input
                type="text"
                className="wl-search-input"
                placeholder="Filter watchlist…"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                aria-label="Filter watchlist"
              />
            </div>
            <button
              type="button"
              className={`icon-btn icon-btn-sm ${showVolume ? 'active-subtle' : ''}`}
              onClick={onToggleShowVolume}
              title={showVolume ? 'Hide 24h volume' : 'Show 24h volume'}
              aria-label="Toggle 24h volume in watchlist"
            >
              <BarChart3 size={12} />
            </button>
            <button
              type="button"
              className={`icon-btn icon-btn-sm ${showFavOnly ? 'active-warn' : ''}`}
              onClick={() => setShowFavOnly((v) => !v)}
              title="Show favorites only"
              aria-label="Show favorites only"
            >
              <Star size={12} fill={showFavOnly ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn-sm"
              onClick={onOpenSearch}
              title="Add symbol to watchlist"
              aria-label="Add symbol to watchlist"
            >
              <Plus size={13} />
            </button>
          </div>

          <div className="wl-col-header">
            {([
              ['symbol', 'Symbol'],
              ['price', 'Last'],
              ['change', '24h %'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`wl-sort ${sortKey === key ? 'active' : ''}`}
                onClick={() => cycleSort(key)}
                title={`Sort by ${label}`}
                aria-label={`Sort by ${label}`}
              >
                <span>{label}</span>
                {sortKey === key && <ArrowDownUp size={9} className={sortDir === 'asc' ? 'flip' : ''} />}
              </button>
            ))}
          </div>

          <div className="wl-list">
            {watchedSymbols.length === 0 ? (
              <div className="empty-state">
                No matching symbols. Click <strong>+</strong> to add pairs.
              </div>
            ) : (
              watchedSymbols.map((s) => (
                <WatchlistRow
                  key={s.tvSymbol}
                  symbol={s}
                  isActive={s.tvSymbol === activeSymbol.tvSymbol}
                  isFavorite={favorites.includes(s.tvSymbol)}
                  showVolume={showVolume}
                  onSelect={onSelectSymbol}
                  onToggleFav={onToggleFavorite}
                  onRemove={onRemoveFromWatchlist}
                />
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'trade' && <DemoTradeTicket activeSymbol={activeSymbol} />}

      {tab === 'levels' && (
        <LevelsTab
          activeSymbol={activeSymbol}
          savedLevels={savedLevels}
          onAddLevel={onAddLevel}
          onRemoveLevel={onRemoveLevel}
        />
      )}

      {tab === 'alerts' && (
        <AlertsTab
          symbols={symbols}
          activeSymbol={activeSymbol}
          priceAlerts={priceAlerts}
          onSelectSymbol={onSelectSymbol}
          onAddAlert={onAddAlert}
          onRearmAlert={onRearmAlert}
          onRemoveAlert={onRemoveAlert}
          onClearTriggeredAlerts={onClearTriggeredAlerts}
        />
      )}

      {tab === 'info' && <InfoTab activeSymbol={activeSymbol} />}
    </aside>
  );
};
