import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DRAWING_CATEGORY_ORDER,
  DRAWING_TOOLS_CATALOG,
  FINAL_SUPPORTED_DRAWING_TOOL_IDS,
  getSupportedDrawingTools,
  isSupportedDrawingToolId,
} from './drawingToolsCatalog';

describe('drawingToolsCatalog', () => {
  it('exposes exactly four supported tools across two categories', () => {
    const supported = getSupportedDrawingTools();
    assert.equal(supported.length, 4);
    assert.deepEqual(
      supported.map((tool) => tool.id).sort(),
      [...FINAL_SUPPORTED_DRAWING_TOOL_IDS].sort(),
    );
    assert.deepEqual([...DRAWING_CATEGORY_ORDER], [
      'Cursors',
      'Lines and Arrows',
    ]);
    for (const category of DRAWING_CATEGORY_ORDER) {
      assert.ok(
        supported.some((tool) => tool.category === category),
        `missing tools for ${category}`,
      );
    }
  });

  it('hides advanced categories and tools from the supported surface', () => {
    const supported = getSupportedDrawingTools();
    assert.equal(
      supported.some((tool) =>
        [
          'Fibonacci',
          'Patterns',
          'Prediction',
          'Shapes',
          'Annotations',
          'Measure',
        ].includes(tool.category),
      ),
      false,
    );
    assert.equal(isSupportedDrawingToolId('fibRetracement'), false);
    assert.equal(isSupportedDrawingToolId('eraser'), false);
    assert.equal(isSupportedDrawingToolId('dot'), false);
    assert.equal(isSupportedDrawingToolId('measure'), false);
    assert.equal(isSupportedDrawingToolId('horizontalLine'), true);
    assert.equal(isSupportedDrawingToolId('trendLine'), true);
    assert.equal(isSupportedDrawingToolId('verticalLine'), true);
    assert.equal(isSupportedDrawingToolId('cursor'), true);
  });

  it('keeps catalog entries self-consistent', () => {
    for (const tool of DRAWING_TOOLS_CATALOG) {
      assert.ok(tool.label.length > 0);
      assert.ok(tool.glyph.length > 0);
      assert.ok(tool.anchors >= 0);
      assert.equal(typeof tool.supported, 'boolean');
    }
    assert.equal(
      DRAWING_TOOLS_CATALOG.filter((tool) => tool.supported).length,
      4,
    );
  });
});
