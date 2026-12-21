import React, { useMemo, useState, useSyncExternalStore } from 'react';
import { ArrowDownUp, ArrowUpRight, Check, Plus, Search, Star, X } from 'lucide-react';
import { ASSET_CLASS_LABELS, CRYPTO_SECTOR_LABELS } from '../config/symbols';
import { marketStore } from '../store/marketStore';
import { telemetryStore } from '../store/telemetryStore';
import type { AssetClass, CryptoSector, MarketSymbol } from '../types/market';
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

const SECTORS: CryptoSector[] = ['L1', 'L2', 'DeFi', 'AI', 'Gaming', 'Meme', 'Gold'];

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
          aria-label={`Toggle favorite ${symbol.display}`}
        >
          <Star size={12} fill={isFavorite ? 'currentColor' : 'none'} className={isFavorite ? 'text-warn' : 'text-muted'} />
        </button>
      </td>
      <td>
        <div className="mkt-sym-cell">
          <div className="mkt-sym-top">
            <strong className="mono">{symbol.display}</strong>
            {symbol.sector && <span className="sector-tag">{symbol.sector}</span>}
          </div>
          <span className="text-muted mkt-sym-name">{symbol.name}</span>
        </div>
      </td>
      <td className="hide-sm">
        <span className="badge badge-muted">{ASSET_CLASS_LABELS[symbol.assetClass]}</span>
      </td>
      <td className="mono text-secondary hide-md">{symbol.exchange}</td>
      <td className="num mono">
        {symbol.binanceSymbol ? (
          quote ? formatPrice(quote.price, symbol.decimals) : '—'
        ) : (
          <span className="text-muted">In Chart</span>
        )}
      </td>
      <td className="num mono">
        {symbol.binanceSymbol ? (
          quote ? (
            <span className={`mkt-chg-pill ${up ? 'text-up bg-up' : 'text-down bg-down'}`}>
              {formatPercent(quote.changePercent24h)}
            </span>
          ) : (
            <span className="text-muted">—</span>
          )
        ) : (
          <span className="text-muted">—</span>
        )}
      </td>
      <td className="num mono text-secondary hide-lg">
        {symbol.binanceSymbol ? (quote ? formatPrice(quote.high24h, symbol.decimals) : '—') : '—'}
      </td>
      <td className="num mono text-secondary hide-lg">
        {symbol.binanceSymbol ? (quote ? formatPrice(quote.low24h, symbol.decimals) : '—') : '—'}
      </td>
      <td className="num mono text-secondary hide-md">
        {symbol.binanceSymbol ? (quote ? `$${formatCompactVolume(quote.volumeQuote24h)}` : '—') : '—'}
      </td>
      <td className="num hide-sm" onClick={(e) => e.stopPropagation()}>
        <div className="mkt-actions">
          <button
            type="button"
            className={`btn btn-xs btn-ghost ${inWatchlist ? 'text-up' : ''}`}
            onClick={() => onToggleWatch(symbol)}
            title={inWatchlist ? 'In Watchlist (click to remove)' : 'Add to Watchlist'}
            aria-label={inWatchlist ? `Remove ${symbol.display} from watchlist` : `Add ${symbol.display} to watchlist`}
          >
            {inWatchlist ? <Check size={11} /> : <Plus size={11} />}
          </button>
          <button type="button" className="btn btn-xs btn-ghost" onClick={() => onOpen(symbol)}>
            <span>Open</span>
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
  const quotesRevision = useSyncExternalStore(
    marketStore.subscribeAllQuotes,
    marketStore.getQuotesRevision,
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
    const totalVol = live.reduce((acc, x) => acc + (Number.isFinite(x.vol) ? x.vol : 0), 0);
    const topGainer = [...live].sort((a, b) => b.chg - a.chg)[0];
    const topLoser = [...live].sort((a, b) => a.chg - b.chg)[0];
    const topVol = [...live].sort((a, b) => b.vol - a.vol)[0];
    return {
      total: live.length,
      gainers,
      losers,
      upPct: (gainers / live.length) * 100,
      totalVol,
      topGainer,
      topLoser,
      topVol,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbols, quotesRevision]);

  if (!pulse) {
    return (
      <div className="mkt-pulse-strip">
        <div className="pulse-cell">
          <span className="pulse-label">Market Pulse</span>
          <span className="skeleton-bar" style={{ width: 120 }} />
        </div>
      </div>
    );
  }

  return (
    <div className="mkt-pulse-strip">
      <div className="pulse-cell pulse-cell-breadth">
        <div className="pulse-top">
          <span className="pulse-label">Crypto Breadth ({pulse.total})</span>
          <span className="pulse-val mono">
            <span className="text-up">{pulse.gainers} up</span>
            <span className="text-muted"> / </span>
            <span className="text-down">{pulse.losers} dn</span>
          </span>
        </div>
        <div className="pulse-breadth-track">
          <div className="pulse-breadth-up" style={{ width: `${pulse.upPct}%` }} />
        </div>
      </div>

      <button type="button" className="pulse-cell pulse-btn" onClick={() => onOpen(pulse.topGainer.symbol)}>
        <span className="pulse-label">Top Gainer</span>
        <span className="pulse-val mono text-up">
          {pulse.topGainer.symbol.display} {formatPercent(pulse.topGainer.chg)}
        </span>
      </button>

      <button type="button" className="pulse-cell pulse-btn" onClick={() => onOpen(pulse.topLoser.symbol)}>
        <span className="pulse-label">Top Loser</span>
        <span className="pulse-val mono text-down">
          {pulse.topLoser.symbol.display} {formatPercent(pulse.topLoser.chg)}
        </span>
      </button>

      <button type="button" className="pulse-cell pulse-btn hide-sm" onClick={() => onOpen(pulse.topVol.symbol)}>
        <span className="pulse-label">Highest 24h Vol</span>
        <span className="pulse-val mono">
          {pulse.topVol.symbol.display} ${formatCompactVolume(pulse.topVol.vol)}
        </span>
      </button>

      <div className="pulse-cell hide-lg">
        <span className="pulse-label">Catalog 24h Vol</span>
        <span className="pulse-val mono">${formatCompactVolume(pulse.totalVol)}</span>
      </div>
    </div>
  );
};

/**
 * Institutional Markets Overview & Scanner workstation.
 * Opening #/markets does NOT load s3.tradingview.com/tv.js until the user opens the terminal view.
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
  const [sector, setSector] = useState<'all' | CryptoSector>('all');
  const [sortKey, setSortKey] = useState<SortKey>('default');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const scriptStatus = useSyncExternalStore(
    telemetryStore.subscribe,
    () => telemetryStore.getSnapshot().scriptStatus,
  );
  const quotesVersion = useSyncExternalStore(
    marketStore.subscribeAllQuotes,
    marketStore.getQuotesRevision,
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
      if ((category === 'crypto' || category === 'all') && sector !== 'all') {
        if (s.sector !== sector) return false;
      }
      if (!q) return true;
      return (
        s.display.toLowerCase().includes(q) ||
        s.tvSymbol.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.exchange.toLowerCase().includes(q) ||
        (s.sector?.toLowerCase().includes(q) ?? false)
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
  }, [symbols, favorites, query, category, sector, sortKey, sortDir, quotesVersion]);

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
          <h1 className="markets-title">Markets Scanner</h1>
          <p className="markets-sub">
            {counts.crypto} live Binance spot pairs · {counts.all - counts.crypto} global equity, FX, index &amp; macro instruments · tv.js{' '}
            <span className={`badge ${scriptStatus === 'ready' ? 'badge-live' : 'badge-muted'}`}>
              {scriptStatus === 'idle' ? 'LAZY' : scriptStatus.toUpperCase()}
            </span>
          </p>
        </div>

        <div className="markets-search-bar">
          <Search size={13} className="text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search symbol, name, exchange, or sector…"
            aria-label="Filter markets"
            className="markets-search-input"
          />
          {query && (
            <button
              type="button"
              className="icon-btn icon-btn-sm"
              onClick={() => setQuery('')}
              aria-label="Clear filter"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      <CryptoPulseStrip symbols={symbols} onOpen={onOpenChart} />

      <div className="markets-toolbar">
        <div className="markets-filter-tabs">
          {(['all', 'fav', 'crypto', 'stocks', 'forex', 'indices', 'commodities'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip-btn ${category === cat ? 'active' : ''}`}
              onClick={() => {
                setCategory(cat);
                if (cat !== 'crypto' && cat !== 'all') setSector('all');
              }}
            >
              {cat === 'all' ? 'All' : cat === 'fav' ? 'Favorites' : ASSET_CLASS_LABELS[cat]}{' '}
              <span className="chip-count">{counts[cat]}</span>
            </button>
          ))}
        </div>

        {(category === 'crypto' || category === 'all') && (
          <div className="markets-sector-tabs">
            <button
              type="button"
              className={`sector-pill ${sector === 'all' ? 'active' : ''}`}
              onClick={() => setSector('all')}
            >
              All Sectors
            </button>
            {SECTORS.map((sec) => (
              <button
                key={sec}
                type="button"
                className={`sector-pill ${sector === sec ? 'active' : ''}`}
                onClick={() => setSector(sec)}
              >
                {CRYPTO_SECTOR_LABELS[sec]}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="markets-table-wrap">
        <table className="data-table markets-table">
          <thead>
            <tr>
              <th style={{ width: 32 }} />
              {renderSortTh('symbol', 'Instrument')}
              <th className="hide-sm">Class</th>
              <th className="hide-md">Exchange</th>
              {renderSortTh('price', 'Last Price', 'num')}
              {renderSortTh('change', '24h %', 'num')}
              <th className="num hide-lg">24h High</th>
              <th className="num hide-lg">24h Low</th>
              {renderSortTh('volume', '24h Vol', 'num hide-md')}
              <th className="num hide-sm" style={{ width: 108 }}>Actions</th>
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
