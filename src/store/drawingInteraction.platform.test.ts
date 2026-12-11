import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import { useDrawingStore } from './drawingStore';

describe('drawing interaction platform', () => {
  beforeEach(() => {
    useDrawingStore.getState().setDrawings([]);
    useDrawingStore.getState().cancelInteraction();
  });

  it('selects the completed drawing and returns to Cross', () => {
    useDrawingStore.getState().setSelectedTool('horizontalLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 1,
      price: 100,
    });
    const state = useDrawingStore.getState();
    assert.equal(state.selectedTool, 'cursor');
    assert.ok(state.selectedDrawingId);
    assert.equal(state.drawings[0]?.id, state.selectedDrawingId);
  });

  it('keeps placement preview out of drawings and history', () => {
    useDrawingStore.getState().setSelectedTool('trendLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 1,
      price: 10,
    });
    useDrawingStore.getState().updatePlacementPreview({ time: 2, price: 20 });
    assert.equal(useDrawingStore.getState().drawings.length, 0);
    assert.equal(useDrawingStore.getState().canUndo(), false);
    const preview = useDrawingStore.getState().getPlacementPreview();
    assert.equal(preview?.type, 'trendLine');
    useDrawingStore.getState().cancelInteraction();
    assert.equal(useDrawingStore.getState().getPlacementPreview(), null);
  });

  it('edits trend anchors with one undo entry and restores on cancel', () => {
    useDrawingStore.getState().setSelectedTool('trendLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 1,
      price: 10,
    });
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 5,
      price: 50,
    });
    const id = useDrawingStore.getState().drawings[0]!.id;
    assert.equal(useDrawingStore.getState().beginAnchorDrag(id, 1), true);
    useDrawingStore.getState().updateAnchorDrag({ time: 8, price: 80 });
    useDrawingStore.getState().updateAnchorDrag({ time: 9, price: 90 });
    useDrawingStore.getState().endAnchorDrag(true);
    const drawing = useDrawingStore.getState().drawings[0];
    assert.equal(drawing && drawing.type === 'trendLine' ? drawing.endTime : null, 9);
    assert.equal(useDrawingStore.getState().undoStack.length >= 2, true);
    useDrawingStore.getState().undo();
    const restored = useDrawingStore.getState().drawings[0];
    assert.equal(
      restored && restored.type === 'trendLine' ? restored.endTime : null,
      5,
    );
  });

  it('moves horizontal lines by price only and blocks locked drawings', () => {
    useDrawingStore.getState().setSelectedTool('horizontalLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 1,
      price: 100,
    });
    const id = useDrawingStore.getState().drawings[0]!.id;
    useDrawingStore.getState().toggleSelectedLock();
    assert.equal(useDrawingStore.getState().beginBodyDrag(id, { time: 1, price: 100 }), false);
    useDrawingStore.getState().toggleSelectedLock();
    assert.equal(useDrawingStore.getState().beginBodyDrag(id, { time: 1, price: 100 }), true);
    useDrawingStore.getState().updateBodyDrag({ time: 50, price: 140 });
    useDrawingStore.getState().endBodyDrag(true);
    const drawing = useDrawingStore.getState().drawings[0];
    assert.equal(
      drawing && drawing.type === 'horizontalLine' ? drawing.price : null,
      140,
    );
  });

  it('deletes only the selected drawing and supports undo', () => {
    useDrawingStore.getState().setSelectedTool('horizontalLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 1,
      price: 10,
    });
    useDrawingStore.getState().setSelectedTool('verticalLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 3,
      price: 1,
    });
    const verticalId = useDrawingStore.getState().drawings[1]!.id;
    useDrawingStore.getState().selectDrawing(verticalId);
    useDrawingStore.getState().deleteSelected();
    assert.equal(useDrawingStore.getState().drawings.length, 1);
    assert.equal(useDrawingStore.getState().drawings[0]?.type, 'horizontalLine');
    assert.equal(useDrawingStore.getState().selectedDrawingId, null);
    useDrawingStore.getState().undo();
    assert.equal(useDrawingStore.getState().drawings.length, 2);
  });

  it('coalesces style changes into undoable updates without pointer spam', () => {
    useDrawingStore.getState().setSelectedTool('verticalLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 7,
      price: 1,
    });
    useDrawingStore.getState().updateSelectedAppearance({ lineWidth: 4 });
    useDrawingStore.getState().updateSelectedAppearance({ lineStyle: 'dashed' });
    assert.equal(
      useDrawingStore.getState().drawings[0]?.appearance.lineWidth,
      4,
    );
    assert.equal(
      useDrawingStore.getState().drawings[0]?.appearance.lineStyle,
      'dashed',
    );
    useDrawingStore.getState().undo();
    assert.equal(
      useDrawingStore.getState().drawings[0]?.appearance.lineStyle,
      'solid',
    );
  });

  it('restores the original drawing when an anchor drag is cancelled', () => {
    useDrawingStore.getState().setSelectedTool('trendLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 1,
      price: 10,
    });
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 4,
      price: 40,
    });
    const id = useDrawingStore.getState().drawings[0]!.id;
    useDrawingStore.getState().beginAnchorDrag(id, 0);
    useDrawingStore.getState().updateAnchorDrag({ time: 99, price: 999 });
    useDrawingStore.getState().endAnchorDrag(false);
    const drawing = useDrawingStore.getState().drawings[0];
    assert.equal(
      drawing && drawing.type === 'trendLine' ? drawing.startTime : null,
      1,
    );
    assert.equal(useDrawingStore.getState().interaction.kind, 'idle');
    assert.equal(useDrawingStore.getState().selectedDrawingId, id);
  });

  it('moves vertical lines by time only', () => {
    useDrawingStore.getState().setSelectedTool('verticalLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 10,
      price: 1,
    });
    const id = useDrawingStore.getState().drawings[0]!.id;
    useDrawingStore.getState().beginBodyDrag(id, { time: 10, price: 50 });
    useDrawingStore.getState().updateBodyDrag({ time: 25, price: 500 });
    useDrawingStore.getState().endBodyDrag(true);
    const drawing = useDrawingStore.getState().drawings[0];
    assert.equal(
      drawing && drawing.type === 'verticalLine' ? drawing.time : null,
      25,
    );
  });

  it('clears interaction state after cancelInteraction mid-drag', () => {
    useDrawingStore.getState().setSelectedTool('horizontalLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 1,
      price: 80,
    });
    const id = useDrawingStore.getState().drawings[0]!.id;
    useDrawingStore.getState().beginBodyDrag(id, { time: 1, price: 80 });
    useDrawingStore.getState().updateBodyDrag({ time: 1, price: 120 });
    useDrawingStore.getState().cancelInteraction();
    assert.equal(useDrawingStore.getState().interaction.kind, 'idle');
    assert.equal(useDrawingStore.getState().selectedDrawingId, null);
    const drawing = useDrawingStore.getState().drawings[0];
    assert.equal(
      drawing && drawing.type === 'horizontalLine' ? drawing.price : null,
      80,
    );
  });

  it('records lock toggles in undo history', () => {
    useDrawingStore.getState().setSelectedTool('horizontalLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 1,
      price: 11,
    });
    useDrawingStore.getState().toggleSelectedLock();
    assert.equal(useDrawingStore.getState().drawings[0]?.locked, true);
    useDrawingStore.getState().undo();
    assert.equal(Boolean(useDrawingStore.getState().drawings[0]?.locked), false);
  });
});
