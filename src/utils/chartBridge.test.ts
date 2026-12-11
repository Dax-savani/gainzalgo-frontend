import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseInboundChartMessage } from './chartBridge';

describe('chartBridge messages', () => {
  it('parses chartClick with time and price', () => {
    const message = parseInboundChartMessage(
      JSON.stringify({
        type: 'chartClick',
        time: 1700000000,
        price: 48000.5,
        candle: {
          time: 1700000000,
          open: 1,
          high: 2,
          low: 0.5,
          close: 1.5,
          volume: 10,
        },
      }),
    );
    assert.deepEqual(message, {
      type: 'chartClick',
      time: 1700000000,
      price: 48000.5,
      candle: {
        time: 1700000000,
        open: 1,
        high: 2,
        low: 0.5,
        close: 1.5,
        volume: 10,
      },
    });
  });

  it('rejects chartClick with invalid price payload', () => {
    const message = parseInboundChartMessage(
      JSON.stringify({
        type: 'chartClick',
        time: 1,
        price: 'nope',
        candle: null,
      }),
    );
    assert.equal(message, null);
  });

  it('parses drawing hit and freehand point messages', () => {
    assert.deepEqual(
      parseInboundChartMessage(
        JSON.stringify({
          type: 'drawingHit',
          id: 'draw_1',
          time: 1700000000,
          price: 48000.5,
        }),
      ),
      {
        type: 'drawingHit',
        id: 'draw_1',
        time: 1700000000,
        price: 48000.5,
      },
    );
    assert.deepEqual(
      parseInboundChartMessage(
        JSON.stringify({
          type: 'freehandPoint',
          time: 1700000001,
          price: 48001,
          phase: 'move',
        }),
      ),
      {
        type: 'freehandPoint',
        time: 1700000001,
        price: 48001,
        phase: 'move',
      },
    );
  });

  it('rejects malformed drawing interaction messages', () => {
    assert.equal(
      parseInboundChartMessage(
        JSON.stringify({
          type: 'drawingHit',
          id: 7,
          time: 1,
          price: 2,
        }),
      ),
      null,
    );
    assert.equal(
      parseInboundChartMessage(
        JSON.stringify({
          type: 'freehandPoint',
          time: 1,
          price: 2,
          phase: 'drag',
        }),
      ),
      null,
    );
  });

  it('parses drawingsRenderStatus payloads', () => {
    assert.deepEqual(
      parseInboundChartMessage(
        JSON.stringify({
          type: 'drawingsRenderStatus',
          unresolved: 2,
          rendered: 3,
          total: 5,
        }),
      ),
      {
        type: 'drawingsRenderStatus',
        unresolved: 2,
        rendered: 3,
        total: 5,
      },
    );
  });
});
