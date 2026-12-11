import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import { useDrawingStore } from '../store/drawingStore';
import {
  clearIfCurrentNotice,
  createTransientNotice,
  isTransientNoticeExpired,
  resetTransientNoticeSequence,
  scheduleTransientNoticeDismissal,
  TRANSIENT_NOTICE_DURATION_MS,
} from './transientNotice';

/**
 * Models the Clear all confirm flow used by DrawingToolsSheet + ChartScreen.
 */
function runClearAllFlow(options: {
  confirm: boolean;
  drawingsBefore: number;
}): {
  drawingsAfter: number;
  noticeMessage: string | null;
  canUndoClear: boolean;
} {
  useDrawingStore.getState().setDrawings([]);
  for (let i = 0; i < options.drawingsBefore; i += 1) {
    useDrawingStore.getState().setSelectedTool('horizontalLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 100 + i,
      price: 1000 + i,
    });
  }

  if (!options.confirm) {
    return {
      drawingsAfter: useDrawingStore.getState().drawings.length,
      noticeMessage: null,
      canUndoClear: false,
    };
  }

  useDrawingStore.getState().clearAll();
  const notice = createTransientNotice('All drawings cleared', 'success', 0);
  return {
    drawingsAfter: useDrawingStore.getState().drawings.length,
    noticeMessage: notice.message,
    canUndoClear: useDrawingStore.getState().canUndo(),
  };
}

describe('clearDrawingsConfirm', () => {
  beforeEach(() => {
    resetTransientNoticeSequence();
    useDrawingStore.getState().setDrawings([]);
  });

  it('cancel preserves drawings and emits no success notice', () => {
    const result = runClearAllFlow({ confirm: false, drawingsBefore: 2 });
    assert.equal(result.drawingsAfter, 2);
    assert.equal(result.noticeMessage, null);
  });

  it('confirm clears drawings once and allows undo', () => {
    const result = runClearAllFlow({ confirm: true, drawingsBefore: 3 });
    assert.equal(result.drawingsAfter, 0);
    assert.equal(result.noticeMessage, 'All drawings cleared');
    assert.equal(result.canUndoClear, true);
    useDrawingStore.getState().undo();
    assert.equal(useDrawingStore.getState().drawings.length, 3);
  });

  it('duplicate confirm while already empty is a no-op for history', () => {
    useDrawingStore.getState().clearAll();
    assert.equal(useDrawingStore.getState().canUndo(), false);
    useDrawingStore.getState().clearAll();
    assert.equal(useDrawingStore.getState().canUndo(), false);
  });

  it('success notice expires after 5000ms without market-tick restart', () => {
    const notice = createTransientNotice('All drawings cleared', 'success', 0);
    assert.equal(TRANSIENT_NOTICE_DURATION_MS, 5000);
    assert.equal(isTransientNoticeExpired(notice, 4999), false);
    assert.equal(isTransientNoticeExpired(notice, 5000), true);

    let current = notice;
    const fired: string[] = [];
    const cancel = scheduleTransientNoticeDismissal(
      notice,
      (id) => {
        current = clearIfCurrentNotice(current, id);
        fired.push(id);
      },
      {
        setTimeout: (handler) => {
          handler();
          return 1 as unknown as ReturnType<typeof setTimeout>;
        },
        clearTimeout: () => undefined,
      },
      0,
    );
    assert.deepEqual(fired, [notice.id]);
    assert.equal(current, null);
    cancel();
  });
});
