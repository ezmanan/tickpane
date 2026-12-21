import React, { useState, useSyncExternalStore } from 'react';
import { RotateCcw, X } from 'lucide-react';
import {
  computeLiquidationPrice,
  computeUnrealizedPnl,
  demoTradeStore,
} from '../store/demoTradeStore';
import { marketStore } from '../store/marketStore';
import { formatClockTime, formatPercent, formatPrice, formatQty } from '../utils/format';

interface DemoDeskViewProps {
  onSelectSymbol?: (tvSymbol: string) => void;
}

export const DemoDeskView: React.FC<DemoDeskViewProps> = ({ onSelectSymbol }) => {
  const acct = useSyncExternalStore(demoTradeStore.subscribe, demoTradeStore.getSnapshot);
  useSyncExternalStore(marketStore.subscribeAllQuotes, marketStore.getQuotesRevision);
  const [subTab, setSubTab] = useState<'positions' | 'orders' | 'history'>('positions');

  if (!acct.enabled) {
    return (
      <div className="empty-block">
        <div className="empty-title">Demo Trading Mode is OFF</div>
        <p className="empty-desc">
          Enable Demo Trading to practice simulated paper positions and limit orders against real
          live Binance crypto prices with virtual USDT.
        </p>
        <button
          type="button"
          className="btn btn-sm btn-primary"
          onClick={() => demoTradeStore.setEnabled(true)}
        >
          Enable Demo Trading ($100,000 Virtual USDT)
        </button>
      </div>
    );
  }

  let totalUnrealized = 0;
  let usedMargin = 0;
  for (const p of acct.positions) {
    const q = marketStore.getQuote(p.tvSymbol);
    totalUnrealized += computeUnrealizedPnl(p, q?.price ?? p.entryPrice);
    usedMargin += p.margin;
  }
  const reservedOrders = acct.orders.reduce((acc, o) => acc + o.reservedMargin, 0);
  const equity = acct.cashBalance + reservedOrders + usedMargin + totalUnrealized;
  const returnPct = acct.startingBalance > 0 ? ((equity - acct.startingBalance) / acct.startingBalance) * 100 : 0;
  const realizedPnl = acct.history.reduce((acc, h) => acc + h.pnl, 0);
  const wins = acct.history.filter((h) => h.pnl > 0).length;
  const winRate = acct.history.length > 0 ? (wins / acct.history.length) * 100 : null;

  const handleCloseAll = () => {
    for (const p of [...acct.positions]) {
      const q = marketStore.getQuote(p.tvSymbol);
      const px =
        p.side === 'long'
          ? q?.bidPrice || q?.price || p.entryPrice
          : q?.askPrice || q?.price || p.entryPrice;
      demoTradeStore.closePosition(p.id, px, 'manual', 1);
    }
  };

  return (
    <div className="demo-desk">
      <div className="demo-desk-top">
        <div className="demo-subtabs">
          <span className="badge badge-warn">DEMO</span>
          <button
            type="button"
            className={`demo-subtab ${subTab === 'positions' ? 'active' : ''}`}
            onClick={() => setSubTab('positions')}
          >
            Positions ({acct.positions.length})
          </button>
          <button
            type="button"
            className={`demo-subtab ${subTab === 'orders' ? 'active' : ''}`}
            onClick={() => setSubTab('orders')}
          >
            Open Orders ({acct.orders.length})
          </button>
          <button
            type="button"
            className={`demo-subtab ${subTab === 'history' ? 'active' : ''}`}
            onClick={() => setSubTab('history')}
          >
            History ({acct.history.length})
          </button>
        </div>

        <div className="demo-desk-metrics mono">
          <span>
            Eq <strong>${equity.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>{' '}
            <span className={returnPct >= 0 ? 'text-up' : 'text-down'}>({formatPercent(returnPct)})</span>
          </span>
          <span className="hide-md">
            uPnL{' '}
            <strong className={totalUnrealized >= 0 ? 'text-up' : 'text-down'}>
              {totalUnrealized >= 0 ? '+' : '-'}${Math.abs(totalUnrealized).toFixed(2)}
            </strong>
          </span>
          <span className="hide-lg">
            Realized{' '}
            <strong className={realizedPnl >= 0 ? 'text-up' : 'text-down'}>
              {realizedPnl >= 0 ? '+' : '-'}${Math.abs(realizedPnl).toFixed(2)}
            </strong>
          </span>
          {winRate !== null && (
            <span className="hide-xl">
              Win <strong>{winRate.toFixed(0)}%</strong>
            </span>
          )}
          {acct.positions.length > 0 && (
            <button type="button" className="btn btn-xs btn-ghost text-down" onClick={handleCloseAll}>
              Close All
            </button>
          )}
          <button
            type="button"
            className="btn btn-xs btn-ghost"
            onClick={() => demoTradeStore.resetAccount(acct.startingBalance)}
            title="Reset virtual demo account"
          >
            <RotateCcw size={10} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <div className="demo-desk-body">
        {subTab === 'positions' &&
          (acct.positions.length === 0 ? (
            <div className="bottom-empty">
              No open demo positions. Open the <strong>Trade</strong> tab in the right panel to
              place a simulated Market or Limit order.
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th>Side</th>
                  <th className="num">Size</th>
                  <th className="num">Entry</th>
                  <th className="num">Mark</th>
                  <th className="num hide-md">Est. Liq</th>
                  <th className="num hide-lg">SL / TP</th>
                  <th className="num">uPnL (ROE%)</th>
                  <th className="num">Action</th>
                </tr>
              </thead>
              <tbody>
                {acct.positions.map((p) => {
                  const q = marketStore.getQuote(p.tvSymbol);
                  const mark = q?.price ?? p.entryPrice;
                  const closePx = p.side === 'long' ? q?.bidPrice || mark : q?.askPrice || mark;
                  const uPnl = computeUnrealizedPnl(p, mark);
                  const roe = p.margin > 0 ? (uPnl / p.margin) * 100 : 0;
                  const liq = computeLiquidationPrice(p);
                  return (
                    <tr
                      key={p.id}
                      className="demo-click-row"
                      onClick={() => onSelectSymbol?.(p.tvSymbol)}
                    >
                      <td className="mono"><strong>{p.display}</strong></td>
                      <td>
                        <span className={`badge ${p.side === 'long' ? 'badge-live' : 'badge-down'}`}>
                          {p.side} {p.leverage}x
                        </span>
                      </td>
                      <td className="num mono">{formatQty(p.qty)}</td>
                      <td className="num mono">{formatPrice(p.entryPrice, p.decimals)}</td>
                      <td className="num mono">{formatPrice(mark, p.decimals)}</td>
                      <td className="num mono text-warn hide-md">{formatPrice(liq, p.decimals)}</td>
                      <td className="num mono text-muted hide-lg">
                        {p.stopLoss ? formatPrice(p.stopLoss, p.decimals) : '—'} /{' '}
                        {p.takeProfit ? formatPrice(p.takeProfit, p.decimals) : '—'}
                      </td>
                      <td className={`num mono ${uPnl >= 0 ? 'text-up' : 'text-down'}`}>
                        {uPnl >= 0 ? '+' : '-'}${Math.abs(uPnl).toFixed(2)} ({formatPercent(roe, 1)})
                      </td>
                      <td className="num" onClick={(e) => e.stopPropagation()}>
                        <div className="mkt-actions">
                          <button
                            type="button"
                            className="btn btn-xs btn-ghost"
                            onClick={() => demoTradeStore.closePosition(p.id, closePx, 'manual', 0.5)}
                          >
                            50%
                          </button>
                          <button
                            type="button"
                            className="btn btn-xs btn-ghost text-down"
                            onClick={() => demoTradeStore.closePosition(p.id, closePx, 'manual', 1)}
                          >
                            Close
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ))}

        {subTab === 'orders' &&
          (acct.orders.length === 0 ? (
            <div className="bottom-empty">No open demo limit orders.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th>Side</th>
                  <th className="num">Limit Price</th>
                  <th className="num">Mark</th>
                  <th className="num">Qty</th>
                  <th className="num hide-md">Reserved</th>
                  <th className="num hide-lg">SL / TP</th>
                  <th className="num">Cancel</th>
                </tr>
              </thead>
              <tbody>
                {acct.orders.map((o) => {
                  const q = marketStore.getQuote(o.tvSymbol);
                  return (
                    <tr
                      key={o.id}
                      className="demo-click-row"
                      onClick={() => onSelectSymbol?.(o.tvSymbol)}
                    >
                      <td className="mono"><strong>{o.display}</strong></td>
                      <td>
                        <span className={`badge ${o.side === 'long' ? 'badge-live' : 'badge-down'}`}>
                          {o.side} {o.leverage}x
                        </span>
                      </td>
                      <td className="num mono">{formatPrice(o.limitPrice, o.decimals)}</td>
                      <td className="num mono text-muted">
                        {q ? formatPrice(q.price, o.decimals) : '—'}
                      </td>
                      <td className="num mono">{formatQty(o.qty)}</td>
                      <td className="num mono hide-md">${o.reservedMargin.toFixed(2)}</td>
                      <td className="num mono text-muted hide-lg">
                        {o.stopLoss ? formatPrice(o.stopLoss, o.decimals) : '—'} /{' '}
                        {o.takeProfit ? formatPrice(o.takeProfit, o.decimals) : '—'}
                      </td>
                      <td className="num" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className="btn btn-xs btn-ghost text-down"
                          onClick={() => demoTradeStore.cancelOrder(o.id)}
                          aria-label={`Cancel order ${o.display}`}
                        >
                          <X size={11} />
                          <span>Cancel</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ))}

        {subTab === 'history' &&
          (acct.history.length === 0 ? (
            <div className="bottom-empty">No closed demo trades yet.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Closed</th>
                  <th>Symbol</th>
                  <th>Side</th>
                  <th className="num">Entry → Exit</th>
                  <th className="num hide-md">Qty</th>
                  <th>Reason</th>
                  <th className="num hide-lg">Fee</th>
                  <th className="num">Net PnL (ROE%)</th>
                </tr>
              </thead>
              <tbody>
                {acct.history.map((h) => (
                  <tr
                    key={h.id}
                    className="demo-click-row"
                    onClick={() => onSelectSymbol?.(h.tvSymbol)}
                  >
                    <td className="mono text-muted">{formatClockTime(h.closedAt)}</td>
                    <td className="mono"><strong>{h.display}</strong></td>
                    <td>
                      <span className={`badge ${h.side === 'long' ? 'badge-live' : 'badge-down'}`}>
                        {h.side} {h.leverage}x
                      </span>
                    </td>
                    <td className="num mono">
                      {formatPrice(h.entryPrice, h.decimals)} → {formatPrice(h.exitPrice, h.decimals)}
                    </td>
                    <td className="num mono hide-md">{formatQty(h.qty)}</td>
                    <td>
                      <span className={`badge ${h.reason === 'tp' ? 'badge-live' : h.reason === 'sl' || h.reason === 'liq' ? 'badge-down' : 'badge-muted'}`}>
                        {h.reason}
                      </span>
                    </td>
                    <td className="num mono text-muted hide-lg">${h.fee.toFixed(2)}</td>
                    <td className={`num mono ${h.pnl >= 0 ? 'text-up' : 'text-down'}`}>
                      {h.pnl >= 0 ? '+' : '-'}${Math.abs(h.pnl).toFixed(2)} ({formatPercent(h.roePct, 1)})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
      </div>
    </div>
  );
};
