import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { sheetVariants } from '../constants/sheets';
import { DRAWING_TOOLS_SHEET_DISMISS } from './drawingToolsSheetDismiss';

const sheetSource = readFileSync(
  path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../components/chart/DrawingToolsSheet.tsx',
  ),
  'utf8',
);

describe('drawingToolsSheetDismiss wiring', () => {
  it('matches Chart options header chrome (handle + centered title)', () => {
    assert.equal(DRAWING_TOOLS_SHEET_DISMISS.interactiveDismiss, true);
    assert.equal(DRAWING_TOOLS_SHEET_DISMISS.showHandle, true);
    assert.equal(DRAWING_TOOLS_SHEET_DISMISS.usesSharedTitleRow, true);
    assert.equal(DRAWING_TOOLS_SHEET_DISMISS.contentPullToDismiss, true);
  });

  it('uses Chart options handle metrics while keeping the slate panel fill', () => {
    const drawing = sheetVariants.drawingTools;
    const chartOptions = sheetVariants.chartOptions;
    assert.equal(drawing.handleWidth, chartOptions.handleWidth);
    assert.equal(drawing.handleHeight, chartOptions.handleHeight);
    assert.equal(drawing.handleTopMargin, chartOptions.handleTopMargin);
    assert.equal(drawing.handleColor, chartOptions.handleColor);
    assert.notEqual(drawing.background, chartOptions.background);
  });

  it('wires shared title + handle without a Close chip or nested header', () => {
    assert.match(sheetSource, /title="Drawing tools"/);
    assert.match(
      sheetSource,
      /showHandle=\{DRAWING_TOOLS_SHEET_DISMISS\.showHandle\}/,
    );
    assert.doesNotMatch(sheetSource, /titleAlign=/);
    assert.doesNotMatch(sheetSource, /headerEnd=/);
    assert.doesNotMatch(sheetSource, /header=\{/);
    assert.doesNotMatch(sheetSource, /closeHit|closeVisual|Close<\/Text>/);
  });
});
