import React from 'react';
import { RotateCcw, X } from 'lucide-react';
import { POLL_INTERVAL_OPTIONS, TIMEZONES } from '../config/chartConfig';
import type { UserPreferences } from '../types/market';

interface SettingsModalProps {
  open: boolean;
  prefs: UserPreferences;
  onClose: () => void;
  onUpdatePrefs: (partial: Partial<UserPreferences>, affectsWidget: boolean, label?: string) => void;
  onResetAll: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  prefs,
  onClose,
  onUpdatePrefs,
  onResetAll,
}) => {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Settings" onClick={onClose}>
      <div className="modal-card modal-settings" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span>Terminal &amp; Chart Settings</span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={15} />
          </button>
        </div>

        <div className="modal-body settings-list">
          <div className="setting-row">
            <div>
              <div className="setting-title">Chart Timezone</div>
              <div className="setting-desc">Applies to the TradingView time axis (recreates widget)</div>
            </div>
            <select
              className="select-sm"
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
              <div className="setting-title">Dashboard REST Poll Interval</div>
              <div className="setting-desc">Independent market refresh; never reloads the chart iframe</div>
            </div>
            <select
              className="select-sm"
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
              <div className="setting-title">Show Drawing Side Toolbar</div>
              <div className="setting-desc">Trend lines, Fib tools, shapes, ruler, text annotations</div>
            </div>
            <input
              type="checkbox"
              checked={!prefs.hideSideToolbar}
              onChange={(e) => onUpdatePrefs({ hideSideToolbar: !e.target.checked }, true, 'drawing toolbar visibility')}
            />
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-title">Show TradingView Top Toolbar</div>
              <div className="setting-desc">Access native fx Indicators search, compare, undo/redo, snapshot</div>
            </div>
            <input
              type="checkbox"
              checked={!prefs.hideTopToolbar}
              onChange={(e) => onUpdatePrefs({ hideTopToolbar: !e.target.checked }, true, 'TV top toolbar visibility')}
            />
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-title">Protect Drawings Confirmation</div>
              <div className="setting-desc">Warn before actions that recreate the TradingView iframe</div>
            </div>
            <input
              type="checkbox"
              checked={prefs.protectDrawings}
              onChange={(e) => onUpdatePrefs({ protectDrawings: e.target.checked }, false)}
            />
          </div>

          <div className="setting-note">
            All terminal preferences (watchlist, favorites, theme, symbol, timeframe, studies, and
            local S/R levels) are saved automatically to <code>localStorage</code>.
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
            <RotateCcw size={13} />
            <span>Reset Local Preferences</span>
          </button>
          <button type="button" className="btn btn-sm btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
