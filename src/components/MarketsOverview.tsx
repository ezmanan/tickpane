import React, { useMemo, useState, useSyncExternalStore } from 'react';
import { ArrowUpRight, Search, Star } from 'lucide-react';
import { ASSET_CLASS_LABELS } from '../config/symbols';
import { marketStore } from '../store/marketStore';
import { telemetryStore } from '../store/telemetryStore';
import type { AssetClass, MarketSymbol } from '../types/market';
import { formatCompactVolume, formatPercent, formatPrice } from '../utils/format';

interface MarketsOverviewProps {
  symbols: MarketSymbol[];
  favorites: string[];
  onToggleFavorite: (tvSymbol: string) => void;
  onOpenChart: (symbol: MarketSymbol) => void;
}

const MarketTableRow: React.FC<{
  symbol: MarketSymbol;
  isFavorite: boolean;
  onToggleFav: (tvSymbol: string) => void;
  onOpen: (symbol: MarketSymbol) => void;
}> = React.memo(({ symbol, isFavorite, onToggleFav, onOpen }) => {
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
      <td className="num hide-sm">
        <button type="button" className="btn btn-xs btn-ghost">
          <span>Chart</span>
          <ArrowUpRight size={12} />
        </button>
      </td>
    </tr>
  );
});

/**
 * Lightweight Markets Overview view.
 * Crucially, opening this route (#/markets) does NOT load s3.tradingview.com/tv.js
 * until the user explicitly opens the Chart interface.
 */
export const MarketsOverview: React.FC<MarketsOverviewProps> = ({
  symbols,
  favorites,
  onToggleFavorite,
  onOpenChart,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | 'fav' | AssetClass>('all');
  const scriptStatus = useSyncExternalStore(
    telemetryStore.subscribe,
    () => telemetryStore.getSnapshot().scriptStatus,
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return symbols.filter((s) => {
      if (category === 'fav' && !favorites.includes(s.tvSymbol)) return false;
      if (category !== 'all' && category !== 'fav' && s.assetClass !== category) return false;
      if (!q) return true;
      return (
        s.display.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.exchange.toLowerCase().includes(q)
      );
    });
  }, [symbols, favorites, query, category]);

  return (
    <main className="markets-overview">
      <div className="markets-header">
        <div>
          <h1 className="markets-title">Markets Overview</h1>
          <p className="markets-sub">
            Live Binance crypto tickers update independently. TradingView <code>tv.js</code> status:{' '}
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

      <div className="filter-row markets-filters">
        {(['all', 'fav', 'crypto', 'stocks', 'forex', 'indices', 'commodities'] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            className={`chip-btn ${category === cat ? 'active' : ''}`}
            onClick={() => setCategory(cat)}
          >
            {cat === 'all' ? 'All' : cat === 'fav' ? 'Favorites' : ASSET_CLASS_LABELS[cat]}
          </button>
        ))}
      </div>

      <div className="markets-table-wrap">
        <table className="data-table markets-table">
          <thead>
            <tr>
              <th style={{ width: 36 }} />
              <th>Instrument</th>
              <th className="hide-sm">Class</th>
              <th className="hide-md">Exchange</th>
              <th className="num">Last Price</th>
              <th className="num">24h %</th>
              <th className="num hide-lg">24h High</th>
              <th className="num hide-lg">24h Low</th>
              <th className="num hide-md">24h Quote Vol</th>
              <th className="num hide-sm" style={{ width: 88 }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((s) => (
              <MarketTableRow
                key={s.tvSymbol}
                symbol={s}
                isFavorite={favorites.includes(s.tvSymbol)}
                onToggleFav={onToggleFavorite}
                onOpen={onOpenChart}
              />
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
};
