import React, { useEffect, useRef } from 'react';
import { STUDY_MAP } from '../../config/chartConfig';
import {
  loadTradingViewScript,
  type TradingViewWidgetInstance,
} from '../../services/tvScriptLoader';
import { telemetryStore } from '../../store/telemetryStore';
import type { ChartStyleValue, StudyId, ThemeMode, TimeframeValue } from '../../types/market';

export interface TradingViewChartProps {
  symbol: string;
  interval: TimeframeValue;
  theme: ThemeMode;
  chartStyle: ChartStyleValue;
  timezone: string;
  /** Stable comma-joined sorted list of StudyIds to prevent referential churn */
  studiesKey: string;
  hideSideToolbar: boolean;
  hideTopToolbar: boolean;
  /** Incremented ONLY on explicit manual refresh or user-confirmed reload */
  reloadNonce: number;
  reloadReason: string;
  simulateBlocked: boolean;
}

let globalWidgetSeq = 0;

/**
 * Strictly isolated TradingView Advanced Chart widget host.
 *
 * Critical guarantees:
 * - Does NOT subscribe to marketStore or telemetryStore.
 * - Never re-renders during 5-second REST polls or WebSocket ticks.
 * - Recreates the iframe ONLY when structural chart props explicitly change
 *   (symbol, interval, theme, chartStyle, timezone, studies, toolbar flags, or manual reload).
 * - Cleans up prior widget instance & DOM nodes on unmount/change to prevent duplicates.
 */
const TradingViewChartInner: React.FC<TradingViewChartProps> = ({
  symbol,
  interval,
  theme,
  chartStyle,
  timezone,
  studiesKey,
  hideSideToolbar,
  hideTopToolbar,
  reloadNonce,
  reloadReason,
  simulateBlocked,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const widgetRef = useRef<TradingViewWidgetInstance | null>(null);
  const reloadReasonRef = useRef(reloadReason);
  reloadReasonRef.current = reloadReason;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    const seq = ++globalWidgetSeq;
    const containerId = `tickpane-tv-widget-${seq}`;

    // Always clean out any prior widget DOM before creating a fresh container
    host.innerHTML = '';
    const container = document.createElement('div');
    container.id = containerId;
    container.className = 'tv-widget-container';
    host.appendChild(container);

    const destroyWidget = () => {
      const instance = widgetRef.current;
      widgetRef.current = null;
      if (instance && typeof instance.remove === 'function') {
        try {
          instance.remove();
        } catch {
          // TradingView widget.remove() can throw if iframe was already detached
        }
      }
      if (host) {
        host.innerHTML = '';
      }
    };

    if (simulateBlocked) {
      telemetryStore.setScriptStatus('blocked', {
        error: 'Simulated blocked script mode is active (click "Restore TradingView" to recover).',
      });
      return () => {
        cancelled = true;
        destroyWidget();
      };
    }

    const mount = async () => {
      try {
        await loadTradingViewScript({ forceRetry: reloadNonce > 0 });
        if (cancelled) return;
        if (!window.TradingView?.widget) {
          telemetryStore.setScriptStatus('error', {
            error: 'TradingView widget constructor is unavailable.',
          });
          return;
        }

        const studiesIds = studiesKey
          ? (studiesKey.split(',').filter(Boolean) as StudyId[])
          : [];
        const tvStudies = studiesIds
          .map((id) => STUDY_MAP[id]?.tvStudyId)
          .filter((v): v is string => Boolean(v));

        const isDark = theme === 'dark';

        const widget = new window.TradingView.widget({
          autosize: true,
          symbol,
          interval,
          timezone,
          theme,
          style: chartStyle,
          locale: 'en',
          toolbar_bg: isDark ? '#0D1118' : '#F4F6FA',
          enable_publishing: false,
          allow_symbol_change: true,
          hide_top_toolbar: hideTopToolbar,
          hide_side_toolbar: hideSideToolbar,
          hide_legend: false,
          save_image: true,
          withdateranges: true,
          details: false,
          hotlist: false,
          calendar: false,
          show_popup_button: false,
          container_id: containerId,
          studies: tvStudies,
        });

        widgetRef.current = widget;
        telemetryStore.recordWidgetMount(containerId, symbol, interval, reloadReasonRef.current);
      } catch {
        // Error state is already recorded inside loadTradingViewScript -> telemetryStore
      }
    };

    void mount();

    return () => {
      cancelled = true;
      destroyWidget();
    };
  }, [
    symbol,
    interval,
    theme,
    chartStyle,
    timezone,
    studiesKey,
    hideSideToolbar,
    hideTopToolbar,
    reloadNonce,
    simulateBlocked,
  ]);

  return (
    <div
      ref={hostRef}
      className="tv-widget-host"
      data-tv-symbol={symbol}
      data-tv-interval={interval}
      data-tv-theme={theme}
    />
  );
};

export const TradingViewChart = React.memo(TradingViewChartInner);
