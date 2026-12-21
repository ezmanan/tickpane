import React, { useSyncExternalStore } from 'react';
import { BellRing, X } from 'lucide-react';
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

  if (toasts.length === 0) return null;

  return (
    <div className="alert-toast-stack" role="status" aria-live="polite">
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
