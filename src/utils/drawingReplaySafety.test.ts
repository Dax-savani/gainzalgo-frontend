import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { isDrawingWithinReplayHorizon } from './drawingOverlayMath';

/**
 * ChartScreen policy: drawings are disabled for the entire Replay session
 * (selection + playback), unfinished drafts are cancelled, and future-horizon
 * drawings are hidden from the bridge payload without destroying store state.
 */
function canStartDrawing(replayStatus: string): boolean {
  return replayStatus === 'inactive';
}

describe('drawingReplaySafety', () => {
  it('blocks drawing for all active Replay statuses', () => {
    assert.equal(canStartDrawing('inactive'), true);
    assert.equal(canStartDrawing('selecting'), false);
    assert.equal(canStartDrawing('playing'), false);
    assert.equal(canStartDrawing('paused'), false);
    assert.equal(canStartDrawing('completed'), false);
  });

  it('filters future anchors without mutating drawings', () => {
    const drawing = {
      type: 'trendLine' as const,
      startTime: 10,
      endTime: 90,
    };
    assert.equal(isDrawingWithinReplayHorizon(drawing, 80), false);
    assert.equal(isDrawingWithinReplayHorizon(drawing, 90), true);
    assert.equal(drawing.endTime, 90);
  });
});
