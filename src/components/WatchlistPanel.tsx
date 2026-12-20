import React, { useMemo, useState, useSyncExternalStore } from 'react';
import {
  ArrowDownUp,
  Info,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { DRAWING_TOOLS_GUIDE } from '../config/chartConfig';
import { ASSET_CLASS_LABELS } from '../config/symbols';
import { marketStore } from '../store/marketStore';
import { telemetryStore } from '../store/telemetryStore';
import type { LevelKind, MarketSymbol, SavedLevel } from '../types/market';
import { formatClockTime, formatPercent, formatPrice } from '../utils/format';

interface WatchlistPanelProps {
  symbols: MarketSymbol[];
  watchlist: string[];
  favorites: string[];
  activeSymbol: MarketSymbol;
  savedLevels: SavedLevel[];
  onSelectSymbol: (symbol: MarketSymbol) => void;
  onToggleFavorite: (tvSymbol: string) => void;
  onRemoveFromWatchlist: (tvSymbol: string) => void;
  onOpenSearch: () => void;
  onAddLevel: (tvSymbol: string, price: number, kind: LevelKind, label: string) => void;
  onRemoveLevel: (id: string) => void;
  onCloseMobile?: () => void;
}

/**
 * Isolated Watchlist Row: only re-renders when its own symbol's quote updates.
 */
const WatchlistRow: React.FC<{
  symbol: MarketSymbol;
  isActive: boolean;
  isFavorite: boolean;
  onSelect: (symbol: MarketSymbol) => void;
  onToggleFav: (tvSymbol: string) => void;
  onRemove: (tvSymbol: string) => void;
}> = React.memo(({ symbol, isActive, isFavorite, onSelect, onToggleFav, onRemove }) => {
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
      >
        <Star
          size={11}
          fill={isFavorite ? 'currentColor' : 'none'}
          className={isFavorite ? 'text-warn' : 'text-muted'}
        />
      </button>

      <button
        type="button"
        className="wl-main"
        onClick={() => onSelect(symbol)}
      >
        <div className="wl-sym-col">
          <span className="wl-display">{symbol.display}</span>
          <span className="wl-ex">{symbol.exchange}</span>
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
          Stored in <code>localStorage</code>. Note: drawings made inside the free TradingView
          iframe are not accessible to JS and cannot be persisted here.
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
            required
          />
          <select
            className="select-sm"
            value={kind}
            onChange={(e) => setKind(e.target.value as LevelKind)}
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
            const distPct = quote ? ((lvl.price - quote.price) / quote.price) * 100 : null;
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
        <div className="kv-row"><span>Symbol</span><strong>{activeSymbol.tvSymbol}</strong></div>
        <div className="kv-row"><span>Class</span><span>{ASSET_CLASS_LABELS[activeSymbol.assetClass]}</span></div>
        <div className="kv-row"><span>Exchange</span><span>{activeSymbol.exchange}</span></div>
        <div className="kv-row">
          <span>External Feed</span>
          <span>{activeSymbol.binanceSymbol ? 'Binance REST + WS' : 'TV iframe only'}</span>
        </div>
      </div>

      <div className="info-card">
        <div className="info-card-title">Iframe Stability Telemetry</div>
        <div className="kv-row"><span>Widget Mounts</span><strong className="text-up">{telemetry.widgetMountCount}</strong></div>
        <div className="kv-row"><span>5s Polls (total)</span><span>{telemetry.pollTickCount}</span></div>
        <div className="kv-row"><span>Polls Since Mount</span><strong>{telemetry.pollTicksSinceMount}</strong></div>
        <div className="kv-row"><span>WS Ticks Since Mount</span><span>{telemetry.wsMessagesSinceMount}</span></div>
        <div className="kv-row"><span>Last Mount</span><span>{formatClockTime(telemetry.lastMountAt)}</span></div>
        <div className="kv-row"><span>Last Reason</span><span>{telemetry.lastMountReason}</span></div>
      </div>

      <div className="info-card">
        <div className="info-card-title">Available Drawing Tools (Inside TV)</div>
        {DRAWING_TOOLS_GUIDE.map((g) => (
          <div key={g.group} className="guide-group">
            <div className="guide-title">{g.group}</div>
            <div className="guide-items">{g.tools.join(' · ')}</div>
          </div>
        ))}
      </div>

      <div className="info-card">
        <div className="info-card-title">About ApexTerm</div>
        <div className="kv-row">
          <span>Made by</span>
          <a
            href="https://github.com/ezmanan"
            target="_blank"
            rel="noopener noreferrer"
            className="credit-link"
          >
            ezmanan (GitHub)
          </a>
        </div>
        <div className="kv-row">
          <span>Repository</span>
          <a
            href="https://github.com/ezmanan/apexterm"
            target="_blank"
            rel="noopener noreferrer"
            className="credit-link"
          >
            ezmanan/apexterm
          </a>
        </div>
        <div className="kv-row">
          <span>Live Site</span>
          <a
            href="https://charts.mymn.me"
            target="_blank"
            rel="noopener noreferrer"
            className="credit-link"
          >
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
            Persistent layout/drawing storage requires the licensed TradingView Charting Library.
          </li>
          <li>
            Switching symbols via the widget&apos;s internal search does not notify the outer header.
            Use <strong>Ctrl+K</strong> or the Watchlist to keep both synchronized.
          </li>
          <li>
            Live REST/WS quote feeds &amp; computed indicators cover Binance crypto pairs only.
            Stocks, forex, and commodities display real quotes directly inside the TradingView widget.
          </li>
        </ul>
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
  onSelectSymbol,
  onToggleFavorite,
  onRemoveFromWatchlist,
  onOpenSearch,
  onAddLevel,
  onRemoveLevel,
  onCloseMobile,
}) => {
  const [tab, setTab] = useState<'watchlist' | 'levels' | 'info'>('watchlist');
  const [filterText, setFilterText] = useState('');
  const [showFavOnly, setShowFavOnly] = useState(false);
  const [sortKey, setSortKey] = useState<'default' | 'symbol' | 'change' | 'price'>('default');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const quotesVersion = useSyncExternalStore(
    marketStore.subscribeAllQuotes,
    () => marketStore.getAllQuotes().size,
  );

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
      if (av === null) return 1; // symbols without live quotes always sink
      if (bv === null) return -1;
      return (av - bv) * dir;
    });
    // quotesVersion re-sorts when quotes first arrive; live ticks don't reorder rows
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbols, watchlist, favorites, filterText, showFavOnly, sortKey, sortDir, quotesVersion]);

  const levelCount = savedLevels.filter((l) => l.tvSymbol === activeSymbol.tvSymbol).length;

  return (
    <aside className="side-panel" aria-label="Watchlist and symbol info">
      <div className="panel-tabs">
        <button
          type="button"
          className={`panel-tab ${tab === 'watchlist' ? 'active' : ''}`}
          onClick={() => setTab('watchlist')}
        >
          Watchlist ({watchlist.length})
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
              <Search size={12} className="text-muted" />
              <input
                type="text"
                className="wl-search-input"
                placeholder="Filter watchlist…"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
              />
            </div>
            <button
              type="button"
              className={`icon-btn icon-btn-sm ${showFavOnly ? 'active-warn' : ''}`}
              onClick={() => setShowFavOnly((v) => !v)}
              title="Show favorites only"
            >
              <Star size={12} fill={showFavOnly ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              className="icon-btn icon-btn-sm"
              onClick={onOpenSearch}
              title="Add symbol to watchlist"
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
                  onSelect={onSelectSymbol}
                  onToggleFav={onToggleFavorite}
                  onRemove={onRemoveFromWatchlist}
                />
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'levels' && (
        <LevelsTab
          activeSymbol={activeSymbol}
          savedLevels={savedLevels}
          onAddLevel={onAddLevel}
          onRemoveLevel={onRemoveLevel}
        />
      )}

      {tab === 'info' && <InfoTab activeSymbol={activeSymbol} />}
    </aside>
  );
};
