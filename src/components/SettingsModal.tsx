import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import { POLL_INTERVAL_OPTIONS, TIMEZONES } from '../config/chartConfig';
import { demoTradeStore } from '../store/demoTradeStore';
import { preferencesStore } from '../store/preferencesStore';
import type { UserPreferences } from '../types/market';

interface SettingsModalProps {
  open: boolean;
  prefs: UserPreferences;
  onClose: () => void;
  onUpdatePrefs: (partial: Partial<UserPreferences>, affectsWidget: boolean, label?: string) => void;
  onResetAll: () => void;
}

const SwitchToggle: React.FC<{
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}> = ({ checked, label, onChange }) => (
  <label className="apex-switch">
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
    />
    <span className="apex-switch-track" aria-hidden="true" />
  </label>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  prefs,
  onClose,
  onUpdatePrefs,
  onResetAll,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [importMsg, setImportMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const demoEnabled = useSyncExternalStore(
    demoTradeStore.subscribe,
    () => demoTradeStore.getSnapshot().enabled,
  );

  useEffect(() => {
    if (!open) return;
    setImportMsg(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(prefs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tickpane-preferences-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setImportMsg({ ok: true, text: 'Preferences exported to JSON file.' });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 512 * 1024) {
      setImportMsg({ ok: false, text: 'File too large (max 512 KB).' });
      return;
    }
    try {
      const text = await file.text();
      const res = preferencesStore.importPreferences(text);
      if (res.ok) {
        setImportMsg({ ok: true, text: 'Preferences imported and applied.' });
      } else {
        setImportMsg({ ok: false, text: res.error });
      }
    } catch {
      setImportMsg({ ok: false, text: 'Could not read the selected file.' });
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Settings" onClick={onClose}>
      <div className="modal-card modal-settings" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span>Terminal &amp; Chart Settings</span>
          <button type="button" className="icon-btn icon-btn-sm" onClick={onClose} aria-label="Close">
            <X size={14} />
          </button>
        </div>

        <div className="modal-body settings-list">
          <div className="settings-section-label">Chart Engine</div>

          <div className="setting-row">
            <div>
              <div className="setting-title">Chart Timezone</div>
              <div className="setting-desc">Applies to the TradingView time axis (recreates widget)</div>
            </div>
            <select
              className="select-sm"
              aria-label="Chart Timezone"
              value={prefs.timezone}
              onChange={(e) => onUpdatePrefs({ timezone: e.target.value }, true, `timezone ${e.target.value}`)}
            >
              {TIMEZONES.map((tz) => (
                <option key={tz.value} value={tz.value}>{tz.label}</option>
              ))}
            </select>
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-title">Show Drawing Side Toolbar</div>
              <div className="setting-desc">Trend lines, Fib tools, shapes, ruler, text annotations</div>
            </div>
            <SwitchToggle
              label="Show Drawing Side Toolbar"
              checked={!prefs.hideSideToolbar}
              onChange={(v) => onUpdatePrefs({ hideSideToolbar: !v }, true, 'drawing toolbar visibility')}
            />
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-title">Show TradingView Top Toolbar</div>
              <div className="setting-desc">Native fx Indicators search, compare, undo/redo, snapshot</div>
            </div>
            <SwitchToggle
              label="Show TradingView Top Toolbar"
              checked={!prefs.hideTopToolbar}
              onChange={(v) => onUpdatePrefs({ hideTopToolbar: !v }, true, 'TV top toolbar visibility')}
            />
          </div>

          <div className="settings-section-label">Feeds &amp; Safety</div>

          <div className="setting-row">
            <div>
              <div className="setting-title">Dashboard REST Poll Interval</div>
              <div className="setting-desc">Independent market refresh; never reloads the chart iframe</div>
            </div>
            <select
              className="select-sm"
              aria-label="Dashboard REST Poll Interval"
              value={prefs.pollIntervalMs}
              onChange={(e) => onUpdatePrefs({ pollIntervalMs: Number(e.target.value) }, false)}
            >
              {POLL_INTERVAL_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-title">Protect Drawings Confirmation</div>
              <div className="setting-desc">Warn before actions that recreate the TradingView iframe</div>
            </div>
            <SwitchToggle
              label="Protect Drawings Confirmation"
              checked={prefs.protectDrawings}
              onChange={(v) => onUpdatePrefs({ protectDrawings: v }, false)}
            />
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-title">Price Alert Chime</div>
              <div className="setting-desc">Play a subtle audio tone when a local price alert triggers</div>
            </div>
            <SwitchToggle
              label="Price Alert Chime"
              checked={prefs.alertSoundEnabled}
              onChange={(v) => onUpdatePrefs({ alertSoundEnabled: v }, false)}
            />
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-title">Demo / Paper Trading</div>
              <div className="setting-desc">Practice simulated virtual USDT trades against live Binance quotes</div>
            </div>
            <SwitchToggle
              label="Demo / Paper Trading"
              checked={demoEnabled}
              onChange={(v) => demoTradeStore.setEnabled(v)}
            />
          </div>

          <div className="settings-section-label">Data &amp; Backup</div>

          <div className="setting-row">
            <div>
              <div className="setting-title">Backup &amp; Restore</div>
              <div className="setting-desc">Export or import watchlist, favorites, custom symbols, S/R levels &amp; alerts</div>
            </div>
            <div className="setting-btn-pair">
              <button type="button" className="btn btn-xs btn-ghost" onClick={handleExport}>
                <Download size={12} />
                <span>Export</span>
              </button>
              <button type="button" className="btn btn-xs btn-ghost" onClick={() => fileRef.current?.click()}>
                <Upload size={12} />
                <span>Import</span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                style={{ display: 'none' }}
                onChange={(e) => void handleImportFile(e)}
              />
            </div>
          </div>

          {importMsg && (
            <div className={`setting-status ${importMsg.ok ? 'text-up' : 'text-down'}`}>
              {importMsg.text}
            </div>
          )}

          <div className="setting-note">
            All terminal preferences are stored locally in <code>localStorage</code> with allow-list validation.
          </div>
        </div>

        <div className="modal-footer space-between">
          <button
            type="button"
            className="btn btn-sm btn-ghost text-down"
            onClick={() => {
              onResetAll();
              onClose();
            }}
          >
            <RotateCcw size={12} />
            <span>Reset Preferences</span>
          </button>
          <button type="button" className="btn btn-sm btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
