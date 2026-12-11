import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  arrowHeadPoints,
  circleFromAnchors,
  clipHandleToPlotPane,
  clipPointToPlotPane,
  clipSegmentToPlotPane,
  clippedLine,
  createDrawingInvalidationScheduler,
  describeCursorMode,
  ellipseFromAnchors,
  horizontalRayScreen,
  isDrawingWithinReplayHorizon,
  isPointInPlotPane,
  priceScaleModePolicy,
} from './drawingOverlayMath';

describe('drawingOverlayMath', () => {
  it('clips rays forward-only and extended lines both ways', () => {
    const ray = clippedLine({ x: 50, y: 50 }, { x: 100, y: 50 }, 200, 100, true);
    assert.ok(ray);
    assert.ok(ray.start.x >= 50 - 0.001);
    assert.ok(ray.end.x > 100);

    const extended = clippedLine(
      { x: 50, y: 50 },
      { x: 100, y: 50 },
      200,
      100,
      false,
    );
    assert.ok(extended);
    assert.ok(extended.start.x < 50);
    assert.ok(extended.end.x > 100);
  });

  it('builds arrowheads in the travel direction', () => {
    const right = arrowHeadPoints({ x: 0, y: 0 }, { x: 20, y: 0 }, 10);
    assert.ok(right);
    assert.equal(right[0].x, 20);
    assert.ok(right[1].x < 20);

    const left = arrowHeadPoints({ x: 20, y: 0 }, { x: 0, y: 0 }, 10);
    assert.ok(left);
    assert.equal(left[0].x, 0);
  });

  it('keeps circle and ellipse geometry distinct', () => {
    const circle = circleFromAnchors({ x: 10, y: 10 }, { x: 20, y: 10 });
    assert.equal(circle.cx, 10);
    assert.equal(circle.cy, 10);
    assert.equal(circle.r, 10);

    const ellipse = ellipseFromAnchors({ x: 0, y: 0 }, { x: 40, y: 20 });
    assert.equal(ellipse.cx, 20);
    assert.equal(ellipse.cy, 10);
    assert.equal(ellipse.rx, 20);
    assert.equal(ellipse.ry, 10);
    assert.notEqual(ellipse.rx, ellipse.ry);
  });

  it('extends horizontal rays toward later chart x', () => {
    const ray = horizontalRayScreen({ x: 30, y: 40 }, 300);
    assert.deepEqual(ray.end, { x: 300, y: 40 });
  });

  it('clips trend segments and handles to the plot pane only', () => {
    const clipped = clipSegmentToPlotPane(
      { x: 10, y: 10 },
      { x: 250, y: 10 },
      200,
      100,
    );
    assert.ok(clipped);
    assert.ok(clipped.end.x <= 200 + 1e-6);
    assert.ok(clipped.start.x >= 10 - 1e-6);
    // Inside-only segment stays put (no infinite-line extension).
    const inside = clipSegmentToPlotPane(
      { x: 20, y: 20 },
      { x: 80, y: 40 },
      200,
      100,
    );
    assert.ok(inside);
    assert.equal(inside.start.x, 20);
    assert.equal(inside.end.x, 80);
    assert.equal(isPointInPlotPane({ x: 199, y: 50 }, 200, 100), true);
    assert.equal(isPointInPlotPane({ x: 201, y: 50 }, 200, 100), false);
    assert.deepEqual(clipPointToPlotPane({ x: 250, y: -5 }, 200, 100), {
      x: 200,
      y: 0,
    });
    const handle = clipHandleToPlotPane({ x: 210, y: 50 }, 200, 100, 6);
    assert.ok(handle);
    assert.equal(handle.x, 194);
    assert.equal(
      clipHandleToPlotPane({ x: 900, y: 50 }, 200, 100, 6),
      null,
    );
  });

  it('documents absolute-price scale mode policy', () => {
    const policy = priceScaleModePolicy();
    assert.equal(policy.storesAbsolutePrices, true);
    assert.equal(policy.requiresRedrawOnModeChange, true);
    assert.deepEqual(policy.supportedModes, [
      'normal',
      'percentage',
      'indexedTo100',
    ]);
  });

  it('coalesces drawing invalidations', () => {
    let renders = 0;
    const queued: Array<() => void> = [];
    const scheduler = createDrawingInvalidationScheduler(
      () => {
        renders += 1;
      },
      (cb) => {
        queued.push(cb);
        return queued.length;
      },
      () => {
        queued.length = 0;
      },
    );
    scheduler.invalidate();
    scheduler.invalidate();
    scheduler.invalidate();
    assert.equal(renders, 0);
    assert.equal(scheduler.pending(), true);
    queued[0]();
    assert.equal(renders, 1);
    scheduler.dispose();
  });

  it('hides future-anchored drawings during replay horizons', () => {
    const drawing = {
      type: 'trendLine',
      startTime: 10,
      endTime: 50,
    };
    assert.equal(isDrawingWithinReplayHorizon(drawing, null), true);
    assert.equal(isDrawingWithinReplayHorizon(drawing, 40), false);
    assert.equal(isDrawingWithinReplayHorizon(drawing, 50), true);
    assert.equal(
      isDrawingWithinReplayHorizon({ type: 'horizontalLine' }, 1),
      true,
    );
  });

  it('differentiates cursor modes', () => {
    assert.deepEqual(describeCursorMode('cursor').crosshairMode, 'Normal');
    assert.equal(describeCursorMode('cursor').linesVisible, true);
    assert.equal(describeCursorMode('dot').showPointMarker, true);
    assert.equal(describeCursorMode('dot').linesVisible, false);
    assert.equal(describeCursorMode('arrow').crosshairMode, 'Hidden');
    assert.equal(describeCursorMode('arrow').showArrowMarker, true);
  });
});
