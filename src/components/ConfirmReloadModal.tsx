import React, { useEffect } from 'react';
import { ShieldAlert, X } from 'lucide-react';
import type { PendingReloadAction } from '../types/market';

interface ConfirmReloadModalProps {
  action: PendingReloadAction | null;
  onCancel: () => void;
  onConfirm: () => void;
}

function describeAction(action: PendingReloadAction): string {
  switch (action.type) {
    case 'symbol':
      return `switch symbol to ${action.value}`;
    case 'interval':
      return `change timeframe to ${action.value}`;
    case 'theme':
      return `switch theme to ${action.value}`;
    case 'chartStyle':
      return 'change chart type';
    case 'studies':
      return 'update initial indicator studies';
    case 'manual':
      return 'reload the chart widget';
    case 'settings':
      return `apply ${action.label}`;
  }
}

export const ConfirmReloadModal: React.FC<ConfirmReloadModalProps> = ({
  action,
  onCancel,
  onConfirm,
}) => {
  useEffect(() => {
    if (!action) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [action, onCancel]);

  if (!action) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onCancel}>
      <div className="modal-card modal-confirm" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <ShieldAlert size={16} className="text-warn" />
            <span>Protect Drawings Confirmation</span>
          </div>
          <button type="button" className="icon-btn" onClick={onCancel} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        <div className="modal-body">
          <p className="confirm-text">
            You are about to <strong>{describeAction(action)}</strong>. Because the free
            TradingView <code>tv.js</code> widget has no in-place update API, this will recreate the
            chart iframe and clear any unsaved drawings inside it.
          </p>
          <p className="confirm-sub">
            Tip: Routine 5-second market updates never reload the chart. Disable{' '}
            <strong>Protect Drawings</strong> in the top bar if you prefer instant switching.
          </p>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-sm btn-ghost" onClick={onCancel}>
            Keep Drawings
          </button>
          <button type="button" className="btn btn-sm btn-primary" onClick={onConfirm}>
            Recreate Chart
          </button>
        </div>
      </div>
    </div>
  );
};
