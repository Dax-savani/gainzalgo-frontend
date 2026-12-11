import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import { useDrawingStore } from './drawingStore';

function placeHorizontal(price: number) {
  useDrawingStore.getState().setSelectedTool('horizontalLine');
  return useDrawingStore.getState().placePoint({
    symbol: 'BTCUSDT',
    time: 100,
    price,
  });
}

function placeVertical(time: number) {
  useDrawingStore.getState().setSelectedTool('verticalLine');
  return useDrawingStore.getState().placePoint({
    symbol: 'BTCUSDT',
    time,
    price: 1,
  });
}

describe('drawingStore', () => {
  beforeEach(() => {
    useDrawingStore.getState().setDrawings([]);
    useDrawingStore.getState().cancelInteraction();
  });

  it('places a horizontal line from drawing mode', () => {
    const result = placeHorizontal(42000);
    assert.equal(result.completed, true);
    assert.equal(useDrawingStore.getState().drawings.length, 1);
    assert.equal(useDrawingStore.getState().drawings[0].type, 'horizontalLine');
    assert.equal(useDrawingStore.getState().selectedTool, 'cursor');
  });

  it('requires two points for a trend line and validates anchors', () => {
    useDrawingStore.getState().setSelectedTool('trendLine');
    const first = useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 1,
      price: 10,
    });
    assert.equal(first.completed, false);
    const second = useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 2,
      price: 20,
    });
    assert.equal(second.completed, true);
    assert.equal(useDrawingStore.getState().drawings[0].type, 'trendLine');
  });

  it('supports undo redo and clears redo after a new drawing', () => {
    placeHorizontal(1);
    placeVertical(5);
    assert.equal(useDrawingStore.getState().drawings.length, 2);
    useDrawingStore.getState().undo();
    assert.equal(useDrawingStore.getState().drawings.length, 1);
    assert.equal(useDrawingStore.getState().canRedo(), true);
    useDrawingStore.getState().redo();
    assert.equal(useDrawingStore.getState().drawings.length, 2);

    useDrawingStore.getState().undo();
    placeHorizontal(9);
    assert.equal(useDrawingStore.getState().canRedo(), false);
  });

  it('rejects invalid drawing anchors', () => {
    useDrawingStore.getState().setSelectedTool('horizontalLine');
    const result = useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 1,
      price: Number.NaN,
    });
    assert.equal(result.completed, false);
    assert.equal(useDrawingStore.getState().drawings.length, 0);
  });

  it('rejects unsupported advanced tools and keeps Cross active', () => {
    useDrawingStore.getState().setSelectedTool('fibRetracement');
    assert.equal(useDrawingStore.getState().selectedTool, 'cursor');
    assert.equal(useDrawingStore.getState().interaction.kind, 'idle');
    useDrawingStore.getState().setSelectedTool('eraser');
    assert.equal(useDrawingStore.getState().selectedTool, 'cursor');
    useDrawingStore.getState().setSelectedTool('dot');
    assert.equal(useDrawingStore.getState().selectedTool, 'cursor');
  });

  it('supports clear all with undo restore for remaining tools', () => {
    placeHorizontal(50);
    placeVertical(9);
    useDrawingStore.getState().setSelectedTool('trendLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 1,
      price: 10,
    });
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 2,
      price: 20,
    });
    assert.equal(useDrawingStore.getState().drawings.length, 3);
    useDrawingStore.getState().clearAll();
    assert.equal(useDrawingStore.getState().drawings.length, 0);
    useDrawingStore.getState().undo();
    assert.equal(useDrawingStore.getState().drawings.length, 3);
  });

  it('keeps cursor selection out of undo history', () => {
    useDrawingStore.getState().setSelectedTool('cursor');
    assert.equal(useDrawingStore.getState().selectedTool, 'cursor');
    assert.equal(useDrawingStore.getState().canUndo(), false);
  });

  it('accepts future-pane times for vertical and trend without clamping', () => {
    const lastBar = 1_700_001_800;
    const future = lastBar + 3_600;
    placeVertical(future);
    assert.equal(
      useDrawingStore.getState().drawings[0]?.type === 'verticalLine'
        ? useDrawingStore.getState().drawings[0].time
        : null,
      future,
    );

    useDrawingStore.getState().setSelectedTool('trendLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: lastBar,
      price: 10,
    });
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: future,
      price: 20,
    });
    const trend = useDrawingStore.getState().drawings[1];
    assert.equal(trend?.type, 'trendLine');
    if (trend?.type === 'trendLine') {
      assert.equal(trend.endTime, future);
    }
    useDrawingStore.getState().undo();
    assert.equal(useDrawingStore.getState().drawings.length, 1);
    useDrawingStore.getState().redo();
    const restored = useDrawingStore.getState().drawings[1];
    assert.equal(
      restored?.type === 'trendLine' ? restored.endTime : null,
      future,
    );
  });
});
