import React, { useSyncExternalStore } from 'react';
import { BellRing, TrendingUp, X } from 'lucide-react';
import { demoTradeService } from '../services/demoTradeService';
import { priceAlertService } from '../services/priceAlertService';
import { formatPrice } from '../utils/format';

interface AlertToastsProps {
  onOpenSymbol: (tvSymbol: string) => void;
}

export const AlertToasts: React.FC<AlertToastsProps> = ({ onOpenSymbol }) => {
  const toasts = useSyncExternalStore(
    priceAlertService.subscribeToasts,
    priceAlertService.getToasts,
  );
  const demoEvents = useSyncExternalStore(
    demoTradeService.subscribeEvents,
    demoTradeService.getEvents,
  );

  if (toasts.length === 0 && demoEvents.length === 0) return null;

  return (
    <div className="alert-toast-stack" role="status" aria-live="polite">
      {demoEvents.map((ev) => (
        <div key={ev.id} className={`alert-toast alert-toast-${ev.tone}`}>
          <TrendingUp
            size={14}
            className={`alert-toast-icon ${ev.tone === 'up' ? 'text-up' : ev.tone === 'down' ? 'text-down' : 'text-warn'}`}
          />
          <button
            type="button"
            className="alert-toast-body"
            onClick={() => {
              onOpenSymbol(ev.tvSymbol);
              demoTradeService.dismissEvent(ev.id);
            }}
          >
            <div className="alert-toast-title">{ev.title}</div>
            <div className="alert-toast-sub">{ev.detail}</div>
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-sm"
            onClick={() => demoTradeService.dismissEvent(ev.id)}
            aria-label="Dismiss demo notification"
          >
            <X size={12} />
          </button>
        </div>
      ))}

      {toasts.map((t) => (
        <div key={`${t.id}-${t.triggeredAt}`} className="alert-toast">
          <BellRing size={14} className="text-warn alert-toast-icon" />
          <button
            type="button"
            className="alert-toast-body"
            onClick={() => {
              onOpenSymbol(t.tvSymbol);
              priceAlertService.dismissToast(t.id);
            }}
          >
            <div className="alert-toast-title">
              <span>{t.display}</span>
              <span className={`badge ${t.condition === 'above' ? 'badge-live' : 'badge-down'}`}>
                {t.condition === 'above' ? '≥' : '≤'} {formatPrice(t.targetPrice, t.decimals)}
              </span>
            </div>
            <div className="alert-toast-sub">
              Hit {formatPrice(t.livePrice, t.decimals)}
              {t.note ? ` · ${t.note}` : ''}
            </div>
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-sm"
            onClick={() => priceAlertService.dismissToast(t.id)}
            aria-label="Dismiss alert"
          >
            <X size={12} />
          </button>
        </div>
      ))}
    </div>
  );
};
