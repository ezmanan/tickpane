import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Search, Star, X } from 'lucide-react';
import { ASSET_CLASS_LABELS, parseCustomSymbol } from '../config/symbols';
import type { AssetClass, MarketSymbol } from '../types/market';

interface SymbolSearchModalProps {
  open: boolean;
  symbols: MarketSymbol[];
  activeSymbol: string;
  watchlist: string[];
  favorites: string[];
  onClose: () => void;
  onSelect: (symbol: MarketSymbol) => void;
  onAddToWatchlist: (symbol: MarketSymbol) => void;
  onToggleFavorite: (tvSymbol: string) => void;
}

const FILTER_TABS: { value: 'all' | 'fav' | AssetClass; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'fav', label: 'Favorites' },
  { value: 'crypto', label: 'Crypto' },
  { value: 'stocks', label: 'Stocks' },
  { value: 'forex', label: 'Forex' },
  { value: 'indices', label: 'Indices' },
  { value: 'commodities', label: 'Macro' },
];

export const SymbolSearchModal: React.FC<SymbolSearchModalProps> = ({
  open,
  symbols,
  activeSymbol,
  watchlist,
  favorites,
  onClose,
  onSelect,
  onAddToWatchlist,
  onToggleFavorite,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'fav' | AssetClass>('all');
  const [highlightIdx, setHighlightIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setHighlightIdx(0);
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return symbols.filter((s) => {
      if (filter === 'fav' && !favorites.includes(s.tvSymbol)) return false;
      if (filter !== 'all' && filter !== 'fav' && s.assetClass !== filter) return false;
      if (!q) return true;
      return (
        s.display.toLowerCase().includes(q) ||
        s.tvSymbol.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.exchange.toLowerCase().includes(q)
      );
    });
  }, [symbols, query, filter, favorites]);

  const customCandidate = useMemo(() => {
    const q = query.trim();
    if (!q) return null;
    const parsed = parseCustomSymbol(q);
    if (!parsed) return null;
    if (symbols.some((s) => s.tvSymbol === parsed.tvSymbol)) return null;
    return parsed;
  }, [query, symbols]);

  useEffect(() => {
    setHighlightIdx(0);
  }, [query, filter]);

  const selectableCount = filtered.length + (customCandidate ? 1 : 0);

  useEffect(() => {
    if (!open || !resultsRef.current) return;
    const el = resultsRef.current.querySelector<HTMLElement>('[data-highlighted="true"]');
    el?.scrollIntoView({ block: 'nearest' });
  }, [highlightIdx, open]);

  if (!open) return null;

  const commitSelection = (idx: number) => {
    if (customCandidate && idx === 0) {
      onSelect(customCandidate);
      onClose();
      return;
    }
    const listIdx = customCandidate ? idx - 1 : idx;
    const target = filtered[listIdx];
    if (target) {
      onSelect(target);
      onClose();
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Symbol search" onClick={onClose}>
      <div className="modal-card modal-search" onClick={(e) => e.stopPropagation()}>
        <div className="search-input-row">
          <Search size={16} className="text-muted" />
          <input
            ref={inputRef}
            type="text"
            className="search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pair or enter custom symbol (e.g. BINANCE:PEPEUSDT, NASDAQ:META, FX:AUDUSD)…"
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown' && selectableCount > 0) {
                e.preventDefault();
                setHighlightIdx((i) => (i + 1) % selectableCount);
              } else if (e.key === 'ArrowUp' && selectableCount > 0) {
                e.preventDefault();
                setHighlightIdx((i) => (i - 1 + selectableCount) % selectableCount);
              } else if (e.key === 'Enter' && selectableCount > 0) {
                e.preventDefault();
                commitSelection(highlightIdx);
              }
            }}
          />
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        <div className="filter-row">
          {FILTER_TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              className={`chip-btn ${filter === t.value ? 'active' : ''}`}
              onClick={() => setFilter(t.value)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="search-results" ref={resultsRef}>
          {customCandidate && (
            <div
              className={`search-row search-row-custom ${highlightIdx === 0 ? 'highlighted' : ''}`}
              data-highlighted={highlightIdx === 0}
              onMouseEnter={() => setHighlightIdx(0)}
            >
              <button
                type="button"
                className="search-row-main"
                onClick={() => {
                  onSelect(customCandidate);
                  onClose();
                }}
              >
                <span className="sr-display">{customCandidate.display}</span>
                <span className="sr-name">Open custom TradingView symbol</span>
                <span className="badge badge-accent">{customCandidate.tvSymbol}</span>
              </button>
              <button
                type="button"
                className="btn btn-xs btn-ghost"
                onClick={() => onAddToWatchlist(customCandidate)}
                title="Add to watchlist"
              >
                <Plus size={13} />
                <span>Watch</span>
              </button>
            </div>
          )}

          {filtered.length === 0 && !customCandidate && (
            <div className="empty-state">
              No matching symbols. Try entering an exchange-prefixed symbol like{' '}
              <code>BINANCE:DOTUSDT</code> or <code>NASDAQ:AMZN</code>.
            </div>
          )}

          {filtered.map((s, idx) => {
            const rowIndex = customCandidate ? idx + 1 : idx;
            const isHighlighted = highlightIdx === rowIndex;
            const isFav = favorites.includes(s.tvSymbol);
            const inWatch = watchlist.includes(s.tvSymbol);
            return (
              <div
                key={s.tvSymbol}
                className={`search-row ${s.tvSymbol === activeSymbol ? 'active' : ''} ${isHighlighted ? 'highlighted' : ''}`}
                data-highlighted={isHighlighted}
                onMouseEnter={() => setHighlightIdx(rowIndex)}
              >
                <button
                  type="button"
                  className="fav-btn"
                  onClick={() => onToggleFavorite(s.tvSymbol)}
                  aria-label="Toggle favorite"
                >
                  <Star size={13} fill={isFav ? 'currentColor' : 'none'} className={isFav ? 'text-warn' : 'text-muted'} />
                </button>

                <button
                  type="button"
                  className="search-row-main"
                  onClick={() => {
                    onSelect(s);
                    onClose();
                  }}
                >
                  <span className="sr-display">{s.display}</span>
                  <span className="sr-name">{s.name}</span>
                  <span className="sr-meta">
                    <span className="badge badge-muted">{ASSET_CLASS_LABELS[s.assetClass]}</span>
                    <span className="sr-exchange">{s.exchange}</span>
                    {s.binanceSymbol ? (
                      <span className="badge badge-live">LIVE</span>
                    ) : (
                      <span className="badge badge-info">TV</span>
                    )}
                  </span>
                </button>

                {!inWatch && (
                  <button
                    type="button"
                    className="btn btn-xs btn-ghost"
                    onClick={() => onAddToWatchlist(s)}
                    title="Add to watchlist"
                  >
                    <Plus size={12} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
