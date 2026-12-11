import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  CHART_HEADER_ACTION_ORDER,
  chunkToolsIntoRows,
  DRAWING_CATEGORY_ORDER,
  DRAWING_TOOLS_LAYOUT,
  resolveDrawingToolColumns,
} from './drawingToolsLayout';

describe('drawingToolsLayout', () => {
  it('keeps Chart options before Drawing tools in the header action order', () => {
    assert.deepEqual([...CHART_HEADER_ACTION_ORDER], [
      'chartOptions',
      'drawingTools',
    ]);
  });

  it('uses a two-column grid at common phone widths and one column only when required', () => {
    for (const width of [360, 393, 412, 440]) {
      assert.equal(resolveDrawingToolColumns(width), 2);
    }
    assert.equal(resolveDrawingToolColumns(319), 1);
  });

  it('chunks tools into equal rows without stretching a lone final cell', () => {
    const rows = chunkToolsIntoRows(
      ['a', 'b', 'c', 'd', 'e'],
      2,
    );
    assert.deepEqual(rows, [['a', 'b'], ['c', 'd'], ['e']]);
  });

  it('documents the final two Drawing tools categories', () => {
    assert.deepEqual([...DRAWING_CATEGORY_ORDER], [
      'Cursors',
      'Lines and Arrows',
    ]);
    assert.equal(DRAWING_TOOLS_LAYOUT.toolVisibleHeight, 36);
    assert.equal(DRAWING_TOOLS_LAYOUT.categoryRowHeight, 49);
    assert.equal(DRAWING_TOOLS_LAYOUT.searchHeight, 44);
  });
});
