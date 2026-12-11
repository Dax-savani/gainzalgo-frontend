import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { resolveChartHardwareBackAction } from './chartHardwareBack';

const base = {
  alertsCloseConfirmOpen: false,
  alertsDiscardOpen: false,
  alertsPanelOpen: false,
  chartOptionsOpen: false,
  drawingToolsOpen: false,
  chartSettingsOpen: false,
  indicatorSettingsOpen: false,
  drawingInteractionKind: 'idle' as const,
  selectedDrawingTool: 'cursor' as const,
  selectedDrawingId: null as string | null,
  replayStatus: 'inactive' as const,
};

describe('resolveChartHardwareBackAction', () => {
  it('dismisses alert confirmation before closing the panel', () => {
    assert.equal(
      resolveChartHardwareBackAction({
        ...base,
        alertsPanelOpen: true,
        alertsDiscardOpen: true,
      }),
      'keep-editing-alerts',
    );
  });

  it('closes Alerts when open and no confirmation dialog is showing', () => {
    assert.equal(
      resolveChartHardwareBackAction({
        ...base,
        alertsPanelOpen: true,
      }),
      'close-alerts',
    );
  });

  it('closes the topmost sheet before touching Replay', () => {
    assert.equal(
      resolveChartHardwareBackAction({
        ...base,
        chartOptionsOpen: true,
        replayStatus: 'playing',
      }),
      'close-chart-options',
    );
  });

  it('exits active Replay instead of leaving the app', () => {
    assert.equal(
      resolveChartHardwareBackAction({
        ...base,
        replayStatus: 'playing',
      }),
      'exit-replay',
    );
    assert.equal(
      resolveChartHardwareBackAction({
        ...base,
        replayStatus: 'paused',
      }),
      'exit-replay',
    );
  });

  it('cancels Replay candle selection before exit', () => {
    assert.equal(
      resolveChartHardwareBackAction({
        ...base,
        replayStatus: 'selecting',
      }),
      'cancel-replay-selection',
    );
  });

  it('clears an active drawing tool before propagating', () => {
    assert.equal(
      resolveChartHardwareBackAction({
        ...base,
        selectedDrawingTool: 'trendLine',
      }),
      'clear-drawing-tool',
    );
  });

  it('deselects a selected drawing before clearing tools or Replay', () => {
    assert.equal(
      resolveChartHardwareBackAction({
        ...base,
        selectedDrawingId: 'draw-1',
      }),
      'cancel-drawing-interaction',
    );
  });

  it('propagates when the chart has no dismissible overlay', () => {
    assert.equal(resolveChartHardwareBackAction(base), 'propagate');
  });
});
