import type { ChartSeriesType, ChartTimeframe } from '../types/chart';
import { isSupportedChartSeries } from '../constants/chartOptions';

/** Whether selecting a timeframe should apply a market reload. */
export function shouldApplyTimeframeChange(options: {
  next: ChartTimeframe;
  current: ChartTimeframe;
  replayActive: boolean;
}): boolean {
  if (options.replayActive) {
    return false;
  }
  return options.next !== options.current;
}

/** Whether Replay selection mode may start from Chart options. */
export function shouldStartReplayFromOptions(options: {
  replayActive: boolean;
}): boolean {
  return !options.replayActive;
}

/**
 * Normalize inbound chart-type selection. Unsupported labels map to candles
 * so the UI never claims a type the WebView cannot render.
 */
export function resolveSupportedChartType(
  value: string,
  fallback: ChartSeriesType = 'candles',
): ChartSeriesType {
  if (isSupportedChartSeries(value)) {
    return value;
  }
  return fallback;
}

/**
 * Chart options should hide while Alerts is open to avoid stacked modals.
 */
export function shouldShowChartOptions(options: {
  chartOptionsOpen: boolean;
  alertsPanelOpen: boolean;
}): boolean {
  return options.chartOptionsOpen && !options.alertsPanelOpen;
}

/** How Chart options was opened — three-dot menu vs OHLC timeframe shortcut. */
export type ChartOptionsEntryPoint = 'menu' | 'timeframe';

/** Which content region Chart options should land on when opened. */
export type ChartOptionsSection = 'top' | 'timeframe';

/** Map entry point → initial sheet section (menu = full menu from top). */
export function resolveChartOptionsSection(
  entry: ChartOptionsEntryPoint,
): ChartOptionsSection {
  return entry === 'timeframe' ? 'timeframe' : 'top';
}

export function shouldScrollChartOptionsToTimeframe(
  section: ChartOptionsSection | null | undefined,
): boolean {
  return section === 'timeframe';
}

/**
 * Instant scroll offset for Chart options after layout.
 * Timeframe shortcut uses the measured section Y; menu entry always resets to 0
 * so repeated open/close cycles do not leave a stale offset.
 */
export function resolveChartOptionsScrollY(options: {
  section: ChartOptionsSection;
  timeframeSectionY: number | null;
}): number {
  if (
    options.section === 'timeframe' &&
    options.timeframeSectionY != null &&
    Number.isFinite(options.timeframeSectionY)
  ) {
    return Math.max(0, options.timeframeSectionY);
  }
  return 0;
}
