import type { ReplayStatus } from '../types/replay';
import type { DrawingInteractionMode, DrawingToolId } from '../types/drawings';

export type ChartHardwareBackAction =
  | 'keep-editing-alerts'
  | 'close-alerts'
  | 'close-chart-options'
  | 'close-drawing-tools'
  | 'close-chart-settings'
  | 'close-indicator-settings'
  | 'cancel-drawing-interaction'
  | 'clear-drawing-tool'
  | 'cancel-replay-selection'
  | 'exit-replay'
  | 'propagate';

/**
 * Priority order for Android hardware Back on the main chart screen.
 * Returns the first dismissible interaction; `propagate` lets the OS exit.
 */
export function resolveChartHardwareBackAction(state: {
  alertsCloseConfirmOpen: boolean;
  alertsDiscardOpen: boolean;
  alertsPanelOpen: boolean;
  chartOptionsOpen: boolean;
  drawingToolsOpen: boolean;
  chartSettingsOpen: boolean;
  indicatorSettingsOpen: boolean;
  drawingInteractionKind: DrawingInteractionMode['kind'];
  selectedDrawingTool: DrawingToolId;
  selectedDrawingId: string | null;
  replayStatus: ReplayStatus;
}): ChartHardwareBackAction {
  if (state.alertsCloseConfirmOpen || state.alertsDiscardOpen) {
    return 'keep-editing-alerts';
  }
  if (state.alertsPanelOpen) {
    return 'close-alerts';
  }
  if (state.chartOptionsOpen) {
    return 'close-chart-options';
  }
  if (state.drawingToolsOpen) {
    return 'close-drawing-tools';
  }
  if (state.chartSettingsOpen) {
    return 'close-chart-settings';
  }
  if (state.indicatorSettingsOpen) {
    return 'close-indicator-settings';
  }
  if (state.drawingInteractionKind !== 'idle') {
    return 'cancel-drawing-interaction';
  }
  if (state.selectedDrawingId) {
    return 'cancel-drawing-interaction';
  }
  if (state.selectedDrawingTool !== 'cursor') {
    return 'clear-drawing-tool';
  }
  if (state.replayStatus === 'selecting') {
    return 'cancel-replay-selection';
  }
  if (
    state.replayStatus === 'playing' ||
    state.replayStatus === 'paused' ||
    state.replayStatus === 'loading' ||
    state.replayStatus === 'completed' ||
    state.replayStatus === 'error'
  ) {
    return 'exit-replay';
  }
  return 'propagate';
}
