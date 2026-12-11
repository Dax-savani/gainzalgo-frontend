import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  drawingModeLocksChartInteraction,
  drawingOverlayIsEditing,
  drawingOverlayShouldCapturePointers,
  drawingOverlayShouldRouteSelectedHits,
  toDrawingOverlayMode,
} from './drawingGesturePolicy';

describe('drawingGesturePolicy', () => {
  it('does not cover the pane while placing, selected, or editing', () => {
    assert.equal(drawingOverlayShouldCapturePointers('placing'), false);
    assert.equal(drawingOverlayShouldCapturePointers('selected'), false);
    assert.equal(drawingOverlayShouldCapturePointers('editing'), false);
    assert.equal(drawingOverlayShouldCapturePointers('idle'), false);
    assert.equal(drawingOverlayShouldCapturePointers('erasing'), false);
  });

  it('uses pane capture only for freehand; selected hits are wrap-routed', () => {
    assert.equal(drawingOverlayShouldCapturePointers('freehand'), true);
    assert.equal(drawingOverlayShouldRouteSelectedHits('selected'), true);
    assert.equal(drawingOverlayIsEditing('editing'), true);
  });

  it('locks chart interaction only while placing or actively editing', () => {
    // Manual gestures stay locked; WebView may still programmatic auto-zoom.
    assert.equal(drawingModeLocksChartInteraction('placing'), true);
    assert.equal(drawingModeLocksChartInteraction('editing'), true);
    assert.equal(drawingModeLocksChartInteraction('freehand'), true);
    assert.equal(drawingModeLocksChartInteraction('selected'), false);
    assert.equal(drawingModeLocksChartInteraction('idle'), false);
    assert.equal(drawingModeLocksChartInteraction('erasing'), false);
  });

  it('maps store dragging to editing and placing to capture-free placing', () => {
    assert.equal(
      toDrawingOverlayMode({
        interactionKind: 'placing',
        selectedDrawingId: null,
      }),
      'placing',
    );
    assert.equal(
      toDrawingOverlayMode({
        interactionKind: 'dragging-anchor',
        selectedDrawingId: 'd1',
      }),
      'editing',
    );
    assert.equal(
      toDrawingOverlayMode({
        interactionKind: 'dragging-body',
        selectedDrawingId: 'd1',
      }),
      'editing',
    );
    assert.equal(
      toDrawingOverlayMode({
        interactionKind: 'idle',
        selectedDrawingId: 'd1',
      }),
      'selected',
    );
    assert.equal(
      drawingOverlayShouldCapturePointers(
        toDrawingOverlayMode({
          interactionKind: 'dragging-body',
          selectedDrawingId: 'd1',
        }),
      ),
      false,
    );
  });
});
