import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { RotateCcw, TrendingDown, TrendingUp } from 'lucide-react';
import { demoTradeService } from '../services/demoTradeService';
import {
  computeLiquidationPrice,
  computeUnrealizedPnl,
  DEMO_LEVERAGE_OPTIONS,
  demoTradeStore,
} from '../store/demoTradeStore';
import { marketStore } from '../store/marketStore';
import type { DemoOrderType, DemoSide } from '../types/demo';
import type { MarketSymbol } from '../types/market';
import { formatPercent, formatPrice, formatQty } from '../utils/format';

interface DemoTradeTicketProps {
  activeSymbol: MarketSymbol;
}

const RESET_PRESETS = [10_000, 25_000, 100_000] as const;

export const DemoTradeTicket: React.FC<DemoTradeTicketProps> = ({ activeSymbol }) => {
  const acct = useSyncExternalStore(demoTradeStore.subscribe, demoTradeStore.getSnapshot);
  const quote = useSyncExternalStore(
    (cb) => marketStore.subscribeQuote(activeSymbol.tvSymbol, cb),
    () => marketStore.getQuote(activeSymbol.tvSymbol),
  );
  // Throttled 1.2s aggregate tick keeps multi-symbol equity / uPnL live
  useSyncExternalStore(marketStore.subscribeAllQuotes, marketStore.getQuotesRevision);

  const [side, setSide] = useState<DemoSide>('long');
  const [orderType, setOrderType] = useState<DemoOrderType>('market');
  const [leverage, setLeverage] = useState<number>(5);
  const [limitPriceInput, setLimitPriceInput] = useState('');
  const [notionalInput, setNotionalInput] = useState('1000');
  const [tpInput, setTpInput] = useState('');
  const [slInput, setSlInput] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Clear symbol-specific inputs when switching pair
  useEffect(() => {
    setLimitPriceInput('');
    setTpInput('');
    setSlInput('');
    setFeedback(null);
  }, [activeSymbol.tvSymbol]);

  const d = activeSymbol.decimals;
  const isBinance = Boolean(activeSymbol.binanceSymbol);
  const isLive = Boolean(quote && quote.freshness === 'live' && quote.price > 0);

  // Total demo equity across all open positions & reserved orders
  let totalUnrealized = 0;
  let usedMargin = 0;
  for (const p of acct.positions) {
    const pq = marketStore.getQuote(p.tvSymbol);
    const mark = pq?.price ?? p.entryPrice;
    totalUnrealized += computeUnrealizedPnl(p, mark);
    usedMargin += p.margin;
  }
  const reservedOrders = acct.orders.reduce((acc, o) => acc + o.reservedMargin, 0);
  const totalEquity = acct.cashBalance + reservedOrders + usedMargin + totalUnrealized;

  const execPrice =
    orderType === 'market'
      ? side === 'long'
        ? quote?.askPrice && quote.askPrice > 0
          ? quote.askPrice
          : quote?.price ?? 0
        : quote?.bidPrice && quote.bidPrice > 0
          ? quote.bidPrice
          : quote?.price ?? 0
      : Number(limitPriceInput) || 0;

  const notional = Number(notionalInput) || 0;
  const estQty = execPrice > 0 && notional > 0 ? notional / execPrice : 0;
  const reqMargin = leverage > 0 && notional > 0 ? notional / leverage : 0;
  const estFee = notional > 0 ? notional * acct.feeRate : 0;
  const estLiq =
    execPrice > 0
      ? computeLiquidationPrice({
          id: '',
          tvSymbol: activeSymbol.tvSymbol,
          display: activeSymbol.display,
          decimals: d,
          side,
          qty: estQty || 1,
          entryPrice: execPrice,
          leverage,
          margin: reqMargin || 1,
          stopLoss: null,
          takeProfit: null,
          openedAt: 0,
        })
      : 0;

  const applyPct = (pct: number) => {
    // Reserve fee headroom so 100% never fails fee validation
    const maxNotional = (acct.cashBalance / (1 / leverage + acct.feeRate)) * pct;
    const rounded = Math.max(0, Math.floor(maxNotional));
    setNotionalInput(rounded > 0 ? String(rounded) : '');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!acct.enabled) {
      setFeedback({ ok: false, text: 'Enable Demo Trading above to place paper orders.' });
      return;
    }
    if (!isBinance || !isLive) {
      setFeedback({ ok: false, text: 'Live Binance crypto quote required for demo execution.' });
      return;
    }

    const tp = tpInput.trim() ? Number(tpInput) : null;
    const sl = slInput.trim() ? Number(slInput) : null;
    const payload = {
      tvSymbol: activeSymbol.tvSymbol,
      display: activeSymbol.display,
      decimals: d,
      side,
      notionalUsd: notional,
      price: execPrice,
      leverage,
      stopLoss: sl,
      takeProfit: tp,
    };

    const res =
      orderType === 'market'
        ? demoTradeStore.executeMarketOrder(payload)
        : demoTradeStore.placeLimitOrder(payload);

    if (res.ok) {
      setFeedback({ ok: true, text: res.message });
      demoTradeService.pushEvent({
        tvSymbol: activeSymbol.tvSymbol,
        title: `DEMO ${orderType.toUpperCase()} · ${activeSymbol.display}`,
        detail: res.message,
        tone: side === 'long' ? 'up' : 'down',
      });
      setTpInput('');
      setSlInput('');
      if (orderType === 'limit') demoTradeService.evaluate();
    } else {
      setFeedback({ ok: false, text: res.error });
    }
  };

  const symbolPositions = acct.positions.filter((p) => p.tvSymbol === activeSymbol.tvSymbol);

  return (
    <div className="demo-ticket">
      <div className="demo-ticket-head">
        <div className="demo-head-left">
          <span className="badge badge-warn">DEMO / PAPER</span>
          <span className="demo-head-sub">Virtual USDT</span>
        </div>
        <label className="apex-switch" title="Enable or disable Demo Trading mode">
          <input
            type="checkbox"
            aria-label="Enable Demo Trading"
            checked={acct.enabled}
            onChange={(e) => demoTradeStore.setEnabled(e.target.checked)}
          />
          <span className="apex-switch-track" aria-hidden="true" />
        </label>
      </div>

      {!acct.enabled ? (
        <div className="panel-note">
          <strong>Demo Trading Paused</strong>
          <span>
            Toggle the switch above to practice paper trading with virtual USDT against live
            Binance quotes. Zero real funds or exchange API keys involved.
          </span>
        </div>
      ) : (
        <>
          <div className="demo-acct-bar">
            <div className="demo-stat">
              <span>Equity</span>
              <strong className="mono">
                ${totalEquity.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </strong>
            </div>
            <div className="demo-stat">
              <span>Avail</span>
              <strong className="mono">
                ${acct.cashBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </strong>
            </div>
            <div className="demo-stat">
              <span>uPnL</span>
              <strong className={`mono ${totalUnrealized >= 0 ? 'text-up' : 'text-down'}`}>
                {totalUnrealized >= 0 ? '+' : '-'}${Math.abs(totalUnrealized).toFixed(2)}
              </strong>
            </div>
          </div>

          {!isBinance ? (
            <div className="panel-note">
              <strong>{activeSymbol.display} is TV-iframe only</strong>
              <span>
                Switch to any of the 96 live Binance crypto pairs (e.g. BTC/USDT, ETH/USDT,
                SOL/USDT) to place simulated demo orders against live quotes.
              </span>
            </div>
          ) : (
            <form className="demo-form" onSubmit={handleSubmit}>
              <div className="demo-side-tabs" role="group" aria-label="Order side">
                <button
                  type="button"
                  className={`demo-side-btn ${side === 'long' ? 'active-long' : ''}`}
                  onClick={() => setSide('long')}
                >
                  <TrendingUp size={12} />
                  <span>Buy / Long</span>
                </button>
                <button
                  type="button"
                  className={`demo-side-btn ${side === 'short' ? 'active-short' : ''}`}
                  onClick={() => setSide('short')}
                >
                  <TrendingDown size={12} />
                  <span>Sell / Short</span>
                </button>
              </div>

              <div className="demo-type-row">
                <div className="demo-order-types">
                  {(['market', 'limit'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`demo-type-btn ${orderType === t ? 'active' : ''}`}
                      onClick={() => {
                        setOrderType(t);
                        if (t === 'limit' && !limitPriceInput && quote) {
                          setLimitPriceInput(formatPrice(quote.price, d).replace(/,/g, ''));
                        }
                      }}
                    >
                      {t === 'market' ? 'Market' : 'Limit'}
                    </button>
                  ))}
                </div>

                <div className="demo-lev-group" role="group" aria-label="Leverage">
                  {DEMO_LEVERAGE_OPTIONS.map((lev) => (
                    <button
                      key={lev}
                      type="button"
                      className={`demo-lev-btn mono ${leverage === lev ? 'active' : ''}`}
                      onClick={() => setLeverage(lev)}
                    >
                      {lev}x
                    </button>
                  ))}
                </div>
              </div>

              {orderType === 'market' ? (
                <div className="demo-field">
                  <div className="demo-field-label">
                    <span>Exec Price ({side === 'long' ? 'Best Ask' : 'Best Bid'})</span>
                    <span className="mono">{isLive ? formatPrice(execPrice, d) : '—'}</span>
                  </div>
                </div>
              ) : (
                <div className="demo-field">
                  <div className="demo-field-label">
                    <span>Limit Price ({activeSymbol.quote})</span>
                    {quote && (
                      <button
                        type="button"
                        className="demo-last-fill mono"
                        onClick={() => setLimitPriceInput(formatPrice(quote.price, d).replace(/,/g, ''))}
                      >
                        Last: {formatPrice(quote.price, d)}
                      </button>
                    )}
                  </div>
                  <input
                    type="number"
                    step="any"
                    className="input-sm mono"
                    placeholder="Enter limit price"
                    value={limitPriceInput}
                    onChange={(e) => setLimitPriceInput(e.target.value)}
                    aria-label="Limit price"
                    required
                  />
                </div>
              )}

              <div className="demo-field">
                <div className="demo-field-label">
                  <span>Order Size (USDT Notional)</span>
                  <span className="mono text-muted">
                    {estQty > 0 ? `≈ ${formatQty(estQty)} ${activeSymbol.display.split('/')[0]}` : '—'}
                  </span>
                </div>
                <input
                  type="number"
                  step="any"
                  min="5"
                  className="input-sm mono"
                  placeholder="1000"
                  value={notionalInput}
                  onChange={(e) => setNotionalInput(e.target.value)}
                  aria-label="Order size in USDT"
                  required
                />
                <div className="demo-pct-row">
                  {[0.1, 0.25, 0.5, 1].map((p) => (
                    <button
                      key={p}
                      type="button"
                      className="demo-pct-btn mono"
                      onClick={() => applyPct(p)}
                    >
                      {Math.round(p * 100)}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="demo-risk-row">
                <div className="demo-field">
                  <span className="demo-field-label">Take Profit</span>
                  <input
                    type="number"
                    step="any"
                    className="input-sm mono"
                    placeholder="Optional"
                    value={tpInput}
                    onChange={(e) => setTpInput(e.target.value)}
                    aria-label="Take profit price"
                  />
                </div>
                <div className="demo-field">
                  <span className="demo-field-label">Stop Loss</span>
                  <input
                    type="number"
                    step="any"
                    className="input-sm mono"
                    placeholder="Optional"
                    value={slInput}
                    onChange={(e) => setSlInput(e.target.value)}
                    aria-label="Stop loss price"
                  />
                </div>
              </div>

              <div className="demo-summary">
                <div className="kv-row">
                  <span>Required Margin</span>
                  <span className="mono">${reqMargin.toFixed(2)}</span>
                </div>
                <div className="kv-row">
                  <span>Paper Fee ({(acct.feeRate * 100).toFixed(2)}%)</span>
                  <span className="mono">${estFee.toFixed(2)}</span>
                </div>
                <div className="kv-row">
                  <span>Est. Liquidation</span>
                  <span className="mono text-warn">
                    {estLiq > 0 ? formatPrice(estLiq, d) : '—'}
                  </span>
                </div>
              </div>

              <button
                type="submit"
                className={`btn btn-sm demo-submit ${side === 'long' ? 'demo-submit-long' : 'demo-submit-short'}`}
                disabled={!isLive}
              >
                {side === 'long' ? 'Buy / Long' : 'Sell / Short'} {activeSymbol.display} ({leverage}x)
              </button>

              {feedback && (
                <div className={`demo-feedback ${feedback.ok ? 'text-up' : 'text-down'}`}>
                  {feedback.text}
                </div>
              )}
            </form>
          )}

          {symbolPositions.length > 0 && (
            <div className="demo-active-pos">
              <div className="info-card-title">Open on {activeSymbol.display}</div>
              {symbolPositions.map((p) => {
                const mark = quote?.price ?? p.entryPrice;
                const uPnl = computeUnrealizedPnl(p, mark);
                const roe = p.margin > 0 ? (uPnl / p.margin) * 100 : 0;
                const closePx =
                  p.side === 'long'
                    ? quote?.bidPrice || mark
                    : quote?.askPrice || mark;
                return (
                  <div key={p.id} className="demo-pos-mini">
                    <div className="demo-pos-mini-top">
                      <span className={`badge ${p.side === 'long' ? 'badge-live' : 'badge-down'}`}>
                        {p.side} {p.leverage}x
                      </span>
                      <span className="mono">{formatQty(p.qty)} @ {formatPrice(p.entryPrice, p.decimals)}</span>
                      <strong className={`mono ${uPnl >= 0 ? 'text-up' : 'text-down'}`}>
                        {uPnl >= 0 ? '+' : '-'}${Math.abs(uPnl).toFixed(2)} ({formatPercent(roe, 1)})
                      </strong>
                    </div>
                    <div className="demo-pos-mini-actions">
                      <button
                        type="button"
                        className="btn btn-xs btn-ghost"
                        onClick={() => demoTradeStore.closePosition(p.id, closePx, 'manual', 0.5)}
                      >
                        Close 50%
                      </button>
                      <button
                        type="button"
                        className="btn btn-xs btn-ghost text-down"
                        onClick={() => demoTradeStore.closePosition(p.id, closePx, 'manual', 1)}
                      >
                        Close All
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="demo-reset-bar">
            <span className="text-muted">Reset paper bal:</span>
            <div className="demo-reset-btns">
              {RESET_PRESETS.map((bal) => (
                <button
                  key={bal}
                  type="button"
                  className="btn btn-xs btn-ghost mono"
                  onClick={() => {
                    demoTradeStore.resetAccount(bal);
                    setFeedback({ ok: true, text: `Demo account reset to $${bal.toLocaleString('en-US')}.` });
                  }}
                  title={`Reset demo balance to $${bal.toLocaleString('en-US')}`}
                >
                  <RotateCcw size={9} />
                  <span>${bal / 1000}k</span>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
