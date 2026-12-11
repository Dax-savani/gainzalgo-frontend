import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DRAWING_AUTO_ZOOM_CONFIG,
  computeDrawingAutoZoomRange,
  drawingModeAllowsAutoZoom,
  rightAutoZoomEdgeWidth,
  rightAutoZoomStrength,
} from './drawingAutoZoom';

describe('drawingAutoZoom', () => {
  it('detects the right edge zone without hardcoding axis width', () => {
    const width = 400;
    const edge = rightAutoZoomEdgeWidth(width);
    assert.ok(edge >= DRAWING_AUTO_ZOOM_CONFIG.edgeMinPx);
    assert.ok(edge <= DRAWING_AUTO_ZOOM_CONFIG.edgeMaxPx);
    assert.equal(rightAutoZoomStrength(width - edge - 1, width), 0);
    assert.ok(rightAutoZoomStrength(width - edge / 2, width) > 0.4);
    assert.equal(rightAutoZoomStrength(width, width), 1);
    assert.equal(rightAutoZoomStrength(width + 10, width), 1);
  });

  it('expands future logical range and zooms out until the span cap', () => {
    const first = computeDrawingAutoZoomRange({
      from: 80,
      to: 120,
      barCount: 100,
      strength: 1,
      dtMs: 1000,
    });
    assert.ok(first);
    assert.ok(first.to > 120);
    assert.equal(first.from, 80);

    const atCap = computeDrawingAutoZoomRange({
      from: 0,
      to: DRAWING_AUTO_ZOOM_CONFIG.maxVisibleLogicalBars,
      barCount: 50,
      strength: 1,
      dtMs: 1000,
    });
    assert.ok(atCap);
    assert.equal(
      atCap.to - atCap.from,
      DRAWING_AUTO_ZOOM_CONFIG.maxVisibleLogicalBars,
    );
    assert.ok(atCap.to > DRAWING_AUTO_ZOOM_CONFIG.maxVisibleLogicalBars);
    assert.ok(atCap.from > 0);
  });

  it('stops changing when strength is zero and allows placing/editing only', () => {
    assert.equal(
      computeDrawingAutoZoomRange({
        from: 0,
        to: 40,
        barCount: 40,
        strength: 0,
        dtMs: 16,
      }),
      null,
    );
    assert.equal(drawingModeAllowsAutoZoom('placing', false), true);
    assert.equal(drawingModeAllowsAutoZoom('editing', false), true);
    assert.equal(drawingModeAllowsAutoZoom('idle', true), true);
    assert.equal(drawingModeAllowsAutoZoom('selected', false), false);
    assert.equal(drawingModeAllowsAutoZoom('idle', false), false);
  });

  it('preserves span when only panning after the zoom cap', () => {
    const max = DRAWING_AUTO_ZOOM_CONFIG.maxVisibleLogicalBars;
    const next = computeDrawingAutoZoomRange({
      from: 10,
      to: 10 + max,
      barCount: 20,
      strength: 1,
      dtMs: 500,
    });
    assert.ok(next);
    assert.equal(next.to - next.from, max);
    assert.ok(next.from > 10);
  });
});
