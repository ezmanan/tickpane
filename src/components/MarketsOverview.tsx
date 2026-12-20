import React, { useMemo, useState, useSyncExternalStore } from 'react';
import { ArrowDownUp, ArrowUpRight, Check, Plus, Search, Star } from 'lucide-react';
import { ASSET_CLASS_LABELS } from '../config/symbols';
import { marketStore } from '../store/marketStore';
import { telemetryStore } from '../store/telemetryStore';
import type { AssetClass, MarketSymbol } from '../types/market';
import { formatCompactVolume, formatPercent, formatPrice } from '../utils/format';

interface MarketsOverviewProps {
  symbols: MarketSymbol[];
  watchlist: string[];
  favorites: string[];
  onToggleFavorite: (tvSymbol: string) => void;
  onToggleWatchlist: (symbol: MarketSymbol) => void;
  onOpenChart: (symbol: MarketSymbol) => void;
}

type SortKey = 'default' | 'symbol' | 'price' | 'change' | 'volume';

const MarketTableRow: React.FC<{
  symbol: MarketSymbol;
  isFavorite: boolean;
  inWatchlist: boolean;
  onToggleFav: (tvSymbol: string) => void;
  onToggleWatch: (symbol: MarketSymbol) => void;
  onOpen: (symbol: MarketSymbol) => void;
}> = React.memo(({ symbol, isFavorite, inWatchlist, onToggleFav, onToggleWatch, onOpen }) => {
  const quote = useSyncExternalStore(
    (cb) => marketStore.subscribeQuote(symbol.tvSymbol, cb),
    () => marketStore.getQuote(symbol.tvSymbol),
  );
  const up = (quote?.changePercent24h ?? 0) >= 0;

  return (
    <tr className="market-row" onClick={() => onOpen(symbol)}>
      <td onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="fav-btn"
          onClick={() => onToggleFav(symbol.tvSymbol)}
          aria-label="Toggle favorite"
        >
          <Star size={13} fill={isFavorite ? 'currentColor' : 'none'} className={isFavorite ? 'text-warn' : 'text-muted'} />
        </button>
      </td>
      <td>
        <div className="mkt-sym-cell">
          <strong>{symbol.display}</strong>
          <span className="text-muted">{symbol.name}</span>
        </div>
      </td>
      <td className="hide-sm"><span className="badge badge-muted">{ASSET_CLASS_LABELS[symbol.assetClass]}</span></td>
      <td className="mono hide-md">{symbol.exchange}</td>
      <td className="num mono">
        {symbol.binanceSymbol ? (quote ? formatPrice(quote.price, symbol.decimals) : '—') : <span className="text-muted">In Chart</span>}
      </td>
      <td className={`num mono ${quote ? (up ? 'text-up' : 'text-down') : 'text-muted'}`}>
        {symbol.binanceSymbol ? (quote ? formatPercent(quote.changePercent24h) : '—') : '—'}
      </td>
      <td className="num mono text-muted hide-lg">
        {symbol.binanceSymbol ? (quote ? formatPrice(quote.high24h, symbol.decimals) : '—') : '—'}
      </td>
      <td className="num mono text-muted hide-lg">
        {symbol.binanceSymbol ? (quote ? formatPrice(quote.low24h, symbol.decimals) : '—') : '—'}
      </td>
      <td className="num mono text-muted hide-md">
        {symbol.binanceSymbol ? (quote ? formatCompactVolume(quote.volumeQuote24h) : '—') : '—'}
      </td>
      <td className="num hide-sm" onClick={(e) => e.stopPropagation()}>
        <div className="mkt-actions">
          <button
            type="button"
            className={`btn btn-xs ${inWatchlist ? 'btn-ghost text-up' : 'btn-ghost'}`}
            onClick={() => onToggleWatch(symbol)}
            title={inWatchlist ? 'In Watchlist (click to remove)' : 'Add to Watchlist'}
            aria-label={inWatchlist ? `Remove ${symbol.display} from watchlist` : `Add ${symbol.display} to watchlist`}
          >
            {inWatchlist ? <Check size={11} /> : <Plus size={11} />}
          </button>
          <button type="button" className="btn btn-xs btn-ghost" onClick={() => onOpen(symbol)}>
            <span>Chart</span>
            <ArrowUpRight size={11} />
          </button>
        </div>
      </td>
    </tr>
  );
});

const CryptoPulseStrip: React.FC<{ symbols: MarketSymbol[]; onOpen: (s: MarketSymbol) => void }> = ({
  symbols,
  onOpen,
}) => {
  const quoteCount = useSyncExternalStore(
    marketStore.subscribeAllQuotes,
    () => marketStore.getAllQuotes().size,
  );

  const pulse = useMemo(() => {
    const live: { symbol: MarketSymbol; chg: number; vol: number }[] = [];
    for (const s of symbols) {
      if (!s.binanceSymbol) continue;
      const q = marketStore.getQuote(s.tvSymbol);
      if (q && Number.isFinite(q.changePercent24h)) {
        live.push({ symbol: s, chg: q.changePercent24h, vol: q.volumeQuote24h });
      }
    }
    if (live.length === 0) return null;
    const gainers = live.filter((x) => x.chg >= 0).length;
    const losers = live.length - gainers;
    const topGainer = [...live].sort((a, b) => b.chg - a.chg)[0];
    const topLoser = [...live].sort((a, b) => a.chg - b.chg)[0];
    const topVol = [...live].sort((a, b) => b.vol - a.vol)[0];
    return { total: live.length, gainers, losers, topGainer, topLoser, topVol };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbols, quoteCount]);

  if (!pulse) return null;

  return (
    <div className="mkt-pulse-strip">
      <div className="pulse-item">
        <span className="pulse-label">Crypto Breadth</span>
        <span className="pulse-val mono">
          <span className="text-up">{pulse.gainers} up</span>
          <span className="text-muted"> / </span>
          <span className="text-down">{pulse.losers} dn</span>
        </span>
      </div>
      <button type="button" className="pulse-item pulse-btn" onClick={() => onOpen(pulse.topGainer.symbol)}>
        <span className="pulse-label">Top Gainer</span>
        <span className="pulse-val mono text-up">
          {pulse.topGainer.symbol.display} {formatPercent(pulse.topGainer.chg)}
        </span>
      </button>
      <button type="button" className="pulse-item pulse-btn" onClick={() => onOpen(pulse.topLoser.symbol)}>
        <span className="pulse-label">Top Loser</span>
        <span className="pulse-val mono text-down">
          {pulse.topLoser.symbol.display} {formatPercent(pulse.topLoser.chg)}
        </span>
      </button>
      <button type="button" className="pulse-item pulse-btn hide-sm" onClick={() => onOpen(pulse.topVol.symbol)}>
        <span className="pulse-label">Highest 24h Vol</span>
        <span className="pulse-val mono">
          {pulse.topVol.symbol.display} ${formatCompactVolume(pulse.topVol.vol)}
        </span>
      </button>
    </div>
  );
};

/**
 * Lightweight Markets Overview view.
 * Crucially, opening this route (#/markets) does NOT load s3.tradingview.com/tv.js
 * until the user explicitly opens the Chart interface.
 */
export const MarketsOverview: React.FC<MarketsOverviewProps> = ({
  symbols,
  watchlist,
  favorites,
  onToggleFavorite,
  onToggleWatchlist,
  onOpenChart,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | 'fav' | AssetClass>('all');
  const [sortKey, setSortKey] = useState<SortKey>('default');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const scriptStatus = useSyncExternalStore(
    telemetryStore.subscribe,
    () => telemetryStore.getSnapshot().scriptStatus,
  );
  const quotesVersion = useSyncExternalStore(
    marketStore.subscribeAllQuotes,
    () => marketStore.getAllQuotes().size,
  );

  const counts = useMemo(() => {
    const c: Record<'all' | 'fav' | AssetClass, number> = {
      all: symbols.length,
      fav: favorites.length,
      crypto: 0,
      stocks: 0,
      forex: 0,
      indices: 0,
      commodities: 0,
    };
    for (const s of symbols) c[s.assetClass] += 1;
    return c;
  }, [symbols, favorites.length]);

  const cycleSort = (key: Exclude<SortKey, 'default'>) => {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir(key === 'symbol' ? 'asc' : 'desc');
    } else if (sortDir === (key === 'symbol' ? 'asc' : 'desc')) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey('default');
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = symbols.filter((s) => {
      if (category === 'fav' && !favorites.includes(s.tvSymbol)) return false;
      if (category !== 'all' && category !== 'fav' && s.assetClass !== category) return false;
      if (!q) return true;
      return (
        s.display.toLowerCase().includes(q) ||
        s.tvSymbol.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.exchange.toLowerCase().includes(q)
      );
    });
    if (sortKey === 'default') return list;
    const dir = sortDir === 'asc' ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortKey === 'symbol') return a.display.localeCompare(b.display) * dir;
      const qa = marketStore.getQuote(a.tvSymbol);
      const qb = marketStore.getQuote(b.tvSymbol);
      const va = sortKey === 'price' ? qa?.price : sortKey === 'change' ? qa?.changePercent24h : qa?.volumeQuote24h;
      const vb = sortKey === 'price' ? qb?.price : sortKey === 'change' ? qb?.changePercent24h : qb?.volumeQuote24h;
      if (va === undefined && vb === undefined) return 0;
      if (va === undefined) return 1;
      if (vb === undefined) return -1;
      return (va - vb) * dir;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbols, favorites, query, category, sortKey, sortDir, quotesVersion]);

  const renderSortTh = (key: Exclude<SortKey, 'default'>, label: string, cls = '') => (
    <th className={cls}>
      <button
        type="button"
        className={`th-sort ${sortKey === key ? 'active' : ''}`}
        onClick={() => cycleSort(key)}
      >
        <span>{label}</span>
        {sortKey === key && <ArrowDownUp size={10} className={sortDir === 'asc' ? 'flip' : ''} />}
      </button>
    </th>
  );

  return (
    <main className="markets-overview">
      <div className="markets-header">
        <div>
          <h1 className="markets-title">Markets Overview</h1>
          <p className="markets-sub">
            {counts.crypto} live Binance pairs + {counts.all - counts.crypto} global equity, FX, index &amp; macro instruments. TradingView <code>tv.js</code>:{' '}
            <span className={`badge ${scriptStatus === 'ready' ? 'badge-live' : 'badge-muted'}`}>
              {scriptStatus === 'idle' ? 'LAZY (NOT LOADED)' : scriptStatus.toUpperCase()}
            </span>
          </p>
        </div>

        <div className="markets-search-bar">
          <Search size={14} className="text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter markets…"
            className="markets-search-input"
          />
        </div>
      </div>

      <CryptoPulseStrip symbols={symbols} onOpen={onOpenChart} />

      <div className="filter-row markets-filters">
        {(['all', 'fav', 'crypto', 'stocks', 'forex', 'indices', 'commodities'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            className={`chip-btn ${category === cat ? 'active' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {cat === 'all' ? 'All' : cat === 'fav' ? 'Favorites' : ASSET_CLASS_LABELS[cat]}{' '}
            <span className="chip-count">{counts[cat]}</span>
          </button>
        ))}
      </div>

      <div className="markets-table-wrap">
        <table className="data-table markets-table">
          <thead>
            <tr>
              <th style={{ width: 34 }} />
              {renderSortTh('symbol', 'Instrument')}
              <th className="hide-sm">Class</th>
              <th className="hide-md">Exchange</th>
              {renderSortTh('price', 'Last Price', 'num')}
              {renderSortTh('change', '24h %', 'num')}
              <th className="num hide-lg">24h High</th>
              <th className="num hide-lg">24h Low</th>
              {renderSortTh('volume', '24h Vol', 'num hide-md')}
              <th className="num hide-sm" style={{ width: 118 }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={10} className="empty-state">
                  No instruments match your filter.
                </td>
              </tr>
            ) : (
              filtered.map((s) => (
                <MarketTableRow
                  key={s.tvSymbol}
                  symbol={s}
                  isFavorite={favorites.includes(s.tvSymbol)}
                  inWatchlist={watchlist.includes(s.tvSymbol)}
                  onToggleFav={onToggleFavorite}
                  onToggleWatch={onToggleWatchlist}
                  onOpen={onOpenChart}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
};
