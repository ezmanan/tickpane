import React, { useMemo, useSyncExternalStore } from 'react';
import { Briefcase } from 'lucide-react';
import { marketStore } from '../store/marketStore';
import type { IndicatorSnapshot, MarketSymbol } from '../types/market';
import { formatPrice, formatQty } from '../utils/format';

/* ------------------------------ Order book ------------------------------ */

export const OrderBookView: React.FC<{ activeSymbol: MarketSymbol }> = ({ activeSymbol }) => {
  const book = useSyncExternalStore(marketStore.subscribeDepth, marketStore.getDepth);

  const rows = useMemo(() => {
    if (!book || book.tvSymbol !== activeSymbol.tvSymbol) return null;
    const depth = 12;
    const asks = book.asks.slice(0, depth);
    const bids = book.bids.slice(0, depth);
    let cum = 0;
    const askRows = asks.map((l) => ({ ...l, total: (cum += l.qty) }));
    cum = 0;
    const bidRows = bids.map((l) => ({ ...l, total: (cum += l.qty) }));
    const max = Math.max(askRows.at(-1)?.total ?? 0, bidRows.at(-1)?.total ?? 0, 1e-9);
    const bestAsk = asks[0]?.price;
    const bestBid = bids[0]?.price;
    const spread = bestAsk !== undefined && bestBid !== undefined ? bestAsk - bestBid : null;
    const bidQty = bids.reduce((a, l) => a + l.qty, 0);
    const askQty = asks.reduce((a, l) => a + l.qty, 0);
    const imbalance = bidQty + askQty > 0 ? (bidQty / (bidQty + askQty)) * 100 : null;
    return { askRows, bidRows, max, spread, bestBid, bestAsk, imbalance };
  }, [book, activeSymbol.tvSymbol]);

  if (!activeSymbol.binanceSymbol) {
    return (
      <div className="bottom-empty">
        Order book depth is streamed from Binance for crypto pairs only.{' '}
        <strong>{activeSymbol.tvSymbol}</strong> has no bundled depth feed.
      </div>
    );
  }
  if (!rows) {
    return (
      <div className="bottom-empty">
        Waiting for <strong>{activeSymbol.binanceSymbol}</strong> depth stream…
      </div>
    );
  }

  const d = activeSymbol.decimals;
  const renderSide = (side: 'bid' | 'ask', list: typeof rows.askRows) => (
    <table className="data-table ob-table">
      <thead>
        <tr>
          <th className="num">Price ({activeSymbol.quote})</th>
          <th className="num">Size</th>
          <th className="num">Total</th>
        </tr>
      </thead>
      <tbody>
        {list.map((l) => (
          <tr key={l.price} className="ob-row">
            <td className={`num mono ${side === 'bid' ? 'text-up' : 'text-down'}`}>
              <span
                className={`ob-bar ob-bar-${side}`}
                style={{ width: `${(l.total / rows.max) * 100}%` }}
              />
              {formatPrice(l.price, d)}
            </td>
            <td className="num mono">{formatQty(l.qty)}</td>
            <td className="num mono text-muted">{formatQty(l.total)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <div className="ob-wrap">
      <div className="ob-summary">
        <span>
          Spread{' '}
          <b className="mono">{rows.spread !== null ? formatPrice(rows.spread, d) : '—'}</b>
        </span>
        <span>
          Imbalance{' '}
          <b className="mono">
            {rows.imbalance !== null
              ? `${rows.imbalance.toFixed(1)}% bid / ${(100 - rows.imbalance).toFixed(1)}% ask`
              : '—'}
          </b>
        </span>
        <span className="badge badge-live">LIVE WS · TOP 12</span>
      </div>
      {rows.imbalance !== null && (
        <div className="ob-imbalance-track" aria-label={`Bid ask imbalance ${rows.imbalance.toFixed(1)}% bids`}>
          <div className="ob-imb-bid" style={{ width: `${rows.imbalance}%` }} />
          <div className="ob-imb-ask" style={{ width: `${100 - rows.imbalance}%` }} />
        </div>
      )}
      <div className="ob-sides">
        {renderSide('bid', rows.bidRows)}
        {renderSide('ask', rows.askRows)}
      </div>
    </div>
  );
};

/* ------------------------------- Signals -------------------------------- */

type Bias = 'bullish' | 'bearish' | 'neutral';

interface Signal {
  name: string;
  bias: Bias;
  detail: string;
}

export const deriveSignals = (s: IndicatorSnapshot): Signal[] => {
  const out: Signal[] = [];
  const px = s.lastClose;

  if (s.sma50 !== null && s.sma200 !== null) {
    const bull = s.sma50 > s.sma200;
    out.push({
      name: 'SMA 50 / 200',
      bias: bull ? 'bullish' : 'bearish',
      detail: bull ? 'SMA50 above SMA200' : 'SMA50 below SMA200',
    });
  }
  if (s.ema9 !== null && s.ema21 !== null) {
    const bull = s.ema9 > s.ema21;
    out.push({
      name: 'EMA 9 / 21',
      bias: bull ? 'bullish' : 'bearish',
      detail: bull ? 'Fast EMA above slow EMA' : 'Fast EMA below slow EMA',
    });
  }
  if (s.rsi14 !== null) {
    const bias: Bias = s.rsi14 >= 70 ? 'bearish' : s.rsi14 <= 30 ? 'bullish' : 'neutral';
    out.push({
      name: 'RSI (14)',
      bias,
      detail:
        s.rsi14 >= 70
          ? `${s.rsi14.toFixed(1)} · overbought`
          : s.rsi14 <= 30
            ? `${s.rsi14.toFixed(1)} · oversold`
            : `${s.rsi14.toFixed(1)} · neutral range`,
    });
  }
  if (s.macd) {
    const bull = s.macd.histogram > 0;
    out.push({
      name: 'MACD (12,26,9)',
      bias: bull ? 'bullish' : 'bearish',
      detail: bull ? 'Histogram positive' : 'Histogram negative',
    });
  }
  if (s.bollinger) {
    const pb = s.bollinger.percentB;
    out.push({
      name: 'Bollinger %B',
      bias: pb > 1 ? 'bearish' : pb < 0 ? 'bullish' : 'neutral',
      detail: `%B ${pb.toFixed(2)}${pb > 1 ? ' · above upper band' : pb < 0 ? ' · below lower band' : ' · inside bands'}`,
    });
  }
  if (s.vwap !== null) {
    const bull = px > s.vwap;
    out.push({
      name: 'Price vs VWAP',
      bias: bull ? 'bullish' : 'bearish',
      detail: bull ? 'Trading above VWAP' : 'Trading below VWAP',
    });
  }
  if (s.stochRsiK !== null) {
    const bias: Bias = s.stochRsiK >= 80 ? 'bearish' : s.stochRsiK <= 20 ? 'bullish' : 'neutral';
    out.push({
      name: 'Stoch RSI %K (14)',
      bias,
      detail:
        s.stochRsiK >= 80
          ? `${s.stochRsiK.toFixed(1)} · overbought`
          : s.stochRsiK <= 20
            ? `${s.stochRsiK.toFixed(1)} · oversold`
            : `${s.stochRsiK.toFixed(1)} · neutral range`,
    });
  }
  return out;
}

export const SignalsView: React.FC<{ activeSymbol: MarketSymbol }> = ({ activeSymbol }) => {
  const snap = useSyncExternalStore(marketStore.subscribeIndicators, marketStore.getIndicators);

  if (!activeSymbol.binanceSymbol) {
    return (
      <div className="bottom-empty">
        Signals are computed client-side from Binance klines (crypto only). Use the chart&apos;s
        native indicators for <strong>{activeSymbol.tvSymbol}</strong>.
      </div>
    );
  }
  if (!snap || snap.symbol !== activeSymbol.tvSymbol) {
    return <div className="bottom-empty">Computing signals from live klines…</div>;
  }

  const signals = deriveSignals(snap);
  const bull = signals.filter((x) => x.bias === 'bullish').length;
  const bear = signals.filter((x) => x.bias === 'bearish').length;
  const net: Bias = bull > bear ? 'bullish' : bear > bull ? 'bearish' : 'neutral';

  return (
    <div className="sig-wrap">
      <div className="sig-summary">
        <span className="sig-summary-label">Composite bias</span>
        <span className={`sig-pill sig-${net}`}>{net.toUpperCase()}</span>
        <span className="text-muted mono">
          {bull} bullish · {bear} bearish · {signals.length - bull - bear} neutral
        </span>
      </div>
      <table className="data-table">
        <thead>
          <tr>
            <th>Indicator</th>
            <th>Bias</th>
            <th>Reading</th>
          </tr>
        </thead>
        <tbody>
          {signals.map((x) => (
            <tr key={x.name}>
              <td>{x.name}</td>
              <td>
                <span className={`sig-pill sig-${x.bias}`}>{x.bias}</span>
              </td>
              <td className="mono text-muted">{x.detail}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="sig-note">
        Rule-based readings of indicator state on closed and forming candles. Not trade advice.
      </div>
    </div>
  );
};

/* ------------------------------- Portfolio ------------------------------ */

export const PortfolioView: React.FC = () => (
  <div className="empty-block">
    <Briefcase size={18} className="text-muted" />
    <div className="empty-title">No exchange account connected</div>
    <p className="empty-desc">
      Balances and positions require an authenticated exchange or backend API, which this
      client-only build does not include. No placeholder figures are shown.
    </p>
  </div>
);
