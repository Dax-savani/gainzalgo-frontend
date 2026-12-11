import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { ChartDrawing, DrawingAppearance } from '../types/drawings';
import {
  applyDrawingAppearance,
  buildTrendPreview,
  lockedDrawingPolicy,
  setDrawingLocked,
  translateDrawing,
  updateDrawingAnchor,
} from './drawingInteraction';

const look: DrawingAppearance = {
  color: '#FFFFFF',
  lineWidth: 2,
  opacity: 1,
  lineStyle: 'solid',
};

function trend(): ChartDrawing {
  return {
    id: 't1',
    type: 'trendLine',
    symbol: 'BTCUSDT',
    appearance: look,
    createdAt: 1,
    startTime: 10,
    startPrice: 100,
    endTime: 20,
    endPrice: 200,
  };
}

describe('drawingInteraction', () => {
  it('builds ephemeral trend previews that stay out of permanent ids by default', () => {
    const preview = buildTrendPreview({
      symbol: 'BTCUSDT',
      start: { time: 1, price: 2 },
      end: { time: 3, price: 4 },
      appearance: look,
    });
    assert.equal(preview.id, '__preview_trend__');
    assert.equal(preview.type, 'trendLine');
  });

  it('edits trend anchors independently and rejects zero-length', () => {
    const moved = updateDrawingAnchor(trend(), 1, { time: 30, price: 250 });
    assert.ok(moved);
    assert.equal(moved && moved.type === 'trendLine' ? moved.endTime : null, 30);
    assert.equal(
      updateDrawingAnchor(trend(), 0, { time: 20, price: 200 }),
      null,
    );
  });

  it('constrains horizontal and vertical edits', () => {
    const horizontal = updateDrawingAnchor(
      {
        id: 'h1',
        type: 'horizontalLine',
        symbol: 'BTCUSDT',
        appearance: look,
        createdAt: 1,
        price: 50,
      },
      0,
      { time: 999, price: 77 },
    );
    assert.equal(
      horizontal && horizontal.type === 'horizontalLine'
        ? horizontal.price
        : null,
      77,
    );

    const vertical = updateDrawingAnchor(
      {
        id: 'v1',
        type: 'verticalLine',
        symbol: 'BTCUSDT',
        appearance: look,
        createdAt: 1,
        time: 5,
      },
      0,
      { time: 9, price: 123 },
    );
    assert.equal(
      vertical && vertical.type === 'verticalLine' ? vertical.time : null,
      9,
    );
  });

  it('translates trend by both deltas and respects lock', () => {
    const moved = translateDrawing(trend(), { time: 5, price: -10 });
    assert.equal(moved && moved.type === 'trendLine' ? moved.startTime : null, 15);
    assert.equal(moved && moved.type === 'trendLine' ? moved.endPrice : null, 190);
    assert.equal(
      translateDrawing({ ...trend(), locked: true }, { time: 1, price: 1 }),
      null,
    );
  });

  it('documents lock policy: selectable, styleable, deletable, not movable', () => {
    const policy = lockedDrawingPolicy();
    assert.equal(policy.selectable, true);
    assert.equal(policy.movable, false);
    assert.equal(policy.styleEditable, true);
    assert.equal(policy.deletable, true);
    const locked = setDrawingLocked(trend(), true);
    assert.equal(locked.locked, true);
    const styled = applyDrawingAppearance(locked, { lineWidth: 4 });
    assert.equal(styled.appearance.lineWidth, 4);
  });

  it('allows trend and vertical anchors in the empty future pane', () => {
    const lastBar = 1_700_001_800;
    const tf = 900;
    const futureA = lastBar + 2 * tf;
    const futureB = lastBar + 5 * tf;
    const preview = buildTrendPreview({
      symbol: 'BTCUSDT',
      start: { time: lastBar, price: 100 },
      end: { time: futureB, price: 110 },
      appearance: look,
    });
    assert.equal(preview.endTime, futureB);

    const movedEnd = updateDrawingAnchor(trend(), 1, {
      time: futureA,
      price: 250,
    });
    assert.equal(
      movedEnd && movedEnd.type === 'trendLine' ? movedEnd.endTime : null,
      futureA,
    );

    const translated = translateDrawing(trend(), { time: 3 * tf, price: 0 });
    assert.equal(
      translated && translated.type === 'trendLine'
        ? translated.endTime
        : null,
      20 + 3 * tf,
    );

    const vertical = updateDrawingAnchor(
      {
        id: 'v1',
        type: 'verticalLine',
        symbol: 'BTCUSDT',
        appearance: look,
        createdAt: 1,
        time: lastBar,
      },
      0,
      { time: futureA, price: 1 },
    );
    assert.equal(
      vertical && vertical.type === 'verticalLine' ? vertical.time : null,
      futureA,
    );
  });
});
