import React, { useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUT_GROUPS: { title: string; items: { keys: string[]; label: string }[] }[] = [
  {
    title: 'Navigation & Search',
    items: [
      { keys: ['Ctrl', 'K'], label: 'Open symbol search' },
      { keys: ['/'], label: 'Quick symbol search' },
      { keys: ['↑', '↓', 'Enter'], label: 'Navigate & select search result' },
      { keys: ['Alt', 'M'], label: 'Switch Chart / Markets view' },
      { keys: ['?'], label: 'Show keyboard shortcuts' },
      { keys: ['Esc'], label: 'Close modal, menu, or mobile drawer' },
    ],
  },
  {
    title: 'Panels & Display',
    items: [
      { keys: ['Alt', 'W'], label: 'Toggle right Watchlist panel' },
      { keys: ['Alt', 'B'], label: 'Toggle bottom analytics panel' },
      { keys: ['Alt', 'T'], label: 'Toggle Dark / Light theme' },
      { keys: ['Alt', 'P'], label: 'Toggle Protect Drawings confirmation' },
      { keys: ['Alt', 'F'], label: 'Toggle fullscreen terminal' },
    ],
  },
  {
    title: 'Timeframes (Respects Protect Drawings)',
    items: [
      { keys: ['1'], label: '1m' },
      { keys: ['2'], label: '5m' },
      { keys: ['3'], label: '15m' },
      { keys: ['4'], label: '30m' },
      { keys: ['5'], label: '1H' },
      { keys: ['6'], label: '2H' },
      { keys: ['7'], label: '4H' },
      { keys: ['8'], label: '1D' },
      { keys: ['9'], label: '1W' },
      { keys: ['0'], label: '1M' },
    ],
  },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard shortcuts"
      onClick={onClose}
    >
      <div className="modal-card modal-shortcuts" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-row">
            <Keyboard size={15} className="text-muted" />
            <span>Keyboard Shortcuts</span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        <div className="modal-body shortcuts-body">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title} className="shortcut-group">
              <div className="shortcut-group-title">{group.title}</div>
              <div
                className={
                  group.title.startsWith('Timeframes')
                    ? 'shortcut-grid-compact'
                    : 'shortcut-list'
                }
              >
                {group.items.map((item) => (
                  <div key={item.label} className="shortcut-row">
                    <span className="shortcut-label">{item.label}</span>
                    <span className="shortcut-keys">
                      {item.keys.map((k, idx) => (
                        <React.Fragment key={k}>
                          <kbd className="kbd">{k}</kbd>
                          {idx < item.keys.length - 1 && (
                            <span className="shortcut-plus">+</span>
                          )}
                        </React.Fragment>
                      ))}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="modal-footer space-between">
          <span className="shortcut-hint">
            Shortcuts pause automatically while typing in inputs.
          </span>
          <button type="button" className="btn btn-sm btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
