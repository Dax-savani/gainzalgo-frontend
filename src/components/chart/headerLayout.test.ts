import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

/**
 * Documents the responsive header breakpoints used by ChartHeader.
 * Visual clipping previously occurred when 48dp minHeights + ScrollView
 * left the brand capsule under an opaque right-side options group.
 */
export const HEADER_LAYOUT = {
  rowHeight: 66,
  horizontalPadding: 12,
  gap: 8,
  homeVisibleHeight: 36,
  brandVisibleHeight: 34,
  /** Visible action control size (website ~46×36). */
  actionVisibleWidth: 46,
  actionVisibleHeight: 36,
  compactHomeBelowWidth: 393,
  compactInstrumentBelowWidth: 360,
  brandFlexShrink: 0,
  /** Website order: Chart options (ellipsis) then Drawing tools. */
  actionOrder: ['chartOptions', 'drawingTools'] as const,
} as const;

describe('headerLayout', () => {
  it('keeps brand geometry non-shrinking and compact action visuals', () => {
    assert.equal(HEADER_LAYOUT.brandFlexShrink, 0);
    assert.equal(HEADER_LAYOUT.actionVisibleWidth, 46);
    assert.equal(HEADER_LAYOUT.actionVisibleHeight, 36);
    assert.equal(HEADER_LAYOUT.brandVisibleHeight, 34);
    assert.equal(HEADER_LAYOUT.homeVisibleHeight, 36);
    assert.equal(HEADER_LAYOUT.rowHeight, 66);
  });

  it('defines compact breakpoints without forcing all chrome to 48 tall', () => {
    assert.ok(HEADER_LAYOUT.compactHomeBelowWidth > HEADER_LAYOUT.compactInstrumentBelowWidth);
    assert.ok(HEADER_LAYOUT.actionVisibleHeight < 48);
    assert.ok(HEADER_LAYOUT.homeVisibleHeight < 48);
  });

  it('places Chart options before Drawing tools', () => {
    assert.deepEqual([...HEADER_LAYOUT.actionOrder], [
      'chartOptions',
      'drawingTools',
    ]);
  });
});
