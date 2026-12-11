import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  formatReplayIntervalChip,
  REPLAY_TOOLBAR_CONTROL_ORDER,
  REPLAY_TOOLBAR_LAYOUT,
} from './replayToolbarPresentation';

describe('replayToolbarPresentation', () => {
  it('keeps website control order with group separators', () => {
    assert.deepEqual([...REPLAY_TOOLBAR_CONTROL_ORDER], [
      'select',
      'separator',
      'playPause',
      'prev',
      'next',
      'jump',
      'separator',
      'speed',
      'interval',
      'separator',
      'progress',
      'separator',
      'hide',
      'exit',
    ]);
    assert.equal(REPLAY_TOOLBAR_CONTROL_ORDER.filter((id) => id === 'prev').length, 1);
    assert.equal(REPLAY_TOOLBAR_CONTROL_ORDER.filter((id) => id === 'next').length, 1);
    assert.equal(REPLAY_TOOLBAR_CONTROL_ORDER.filter((id) => id === 'jump').length, 1);
  });

  it('matches measured website toolbar dimensions', () => {
    assert.equal(REPLAY_TOOLBAR_LAYOUT.minHeight, 61);
    assert.equal(REPLAY_TOOLBAR_LAYOUT.paddingHorizontal, 12);
    assert.equal(REPLAY_TOOLBAR_LAYOUT.paddingVertical, 8);
    assert.equal(REPLAY_TOOLBAR_LAYOUT.controlGap, 4);
    assert.equal(REPLAY_TOOLBAR_LAYOUT.buttonSize, 44);
    assert.equal(REPLAY_TOOLBAR_LAYOUT.buttonRadius, 12);
    assert.equal(REPLAY_TOOLBAR_LAYOUT.background, 'rgba(5,5,8,0.9)');
    assert.equal(REPLAY_TOOLBAR_LAYOUT.progressColor, '#6B7280');
  });

  it('labels candle intervals accurately and uses Tick only for 1tick trades', () => {
    assert.equal(formatReplayIntervalChip('15m', 'candle'), '15m');
    assert.equal(formatReplayIntervalChip('1h', 'candle'), '1h');
    assert.equal(formatReplayIntervalChip('1tick', 'aggregate-trade'), 'Tick');
    assert.equal(formatReplayIntervalChip('350ms', 'aggregate-trade'), '350ms');
    assert.notEqual(formatReplayIntervalChip('15m', 'candle'), 'Tick');
  });
});
