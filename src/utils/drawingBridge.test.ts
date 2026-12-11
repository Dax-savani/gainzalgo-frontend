import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { ChartDrawing } from '../types/drawings';
import { toDrawingBridgeItems } from './drawingBridge';

describe('toDrawingBridgeItems', () => {
  it('maps anchored drawings into bridge payloads', () => {
    const drawings: ChartDrawing[] = [
      {
        id: 'h1',
        type: 'horizontalLine',
        symbol: 'BTCUSDT',
        price: 100,
        appearance: {
          color: '#FFFFFF',
          lineWidth: 2,
          opacity: 0.5,
          lineStyle: 'dashed',
        },
        createdAt: 1,
      },
      {
        id: 't1',
        type: 'trendLine',
        symbol: 'BTCUSDT',
        startTime: 1,
        startPrice: 10,
        endTime: 2,
        endPrice: 20,
        appearance: {
          color: '#AABBCC',
          lineWidth: 1,
          opacity: 1,
          lineStyle: 'solid',
        },
        createdAt: 2,
      },
    ];
    const items = toDrawingBridgeItems(drawings);
    assert.equal(items.length, 2);
    assert.equal(items[0].type, 'horizontalLine');
    assert.equal(items[0].lineStyle, 2);
    assert.match(items[0].color, /^#FFFFFF80$/i);
    assert.equal(items[1].type, 'trendLine');
  });
});
