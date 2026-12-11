import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  BRAND_BARS,
  BRAND_VIEWBOX,
  BRAND_VIEWBOX_ATTR,
  BRAND_WATERMARK,
} from './brandGeometry';

describe('brandGeometry', () => {
  it('matches the verified website SVG viewBox', () => {
    assert.equal(BRAND_VIEWBOX.minX, 5.59);
    assert.equal(BRAND_VIEWBOX.minY, 5.12);
    assert.equal(BRAND_VIEWBOX.width, 20.82);
    assert.equal(BRAND_VIEWBOX.height, 21.76);
    assert.equal(BRAND_VIEWBOX_ATTR, '5.59 5.12 20.82 21.76');
  });

  it('defines three rounded logo bars with official fills geometry', () => {
    assert.equal(BRAND_BARS.length, 3);
    assert.deepEqual(BRAND_BARS[0], {
      x: 5.59,
      y: 11.65,
      width: 5.28,
      height: 15.23,
      rx: 0.74,
    });
    assert.deepEqual(BRAND_BARS[1], {
      x: 13.36,
      y: 17.87,
      width: 5.28,
      height: 9.01,
      rx: 0.74,
    });
    assert.deepEqual(BRAND_BARS[2], {
      x: 21.13,
      y: 5.12,
      width: 5.28,
      height: 21.76,
      rx: 0.74,
    });
  });

  it('exposes watermark proportions without forcing screen placement', () => {
    assert.equal(BRAND_WATERMARK.symbolWidth, 16.1875);
    assert.equal(BRAND_WATERMARK.wordmarkFontSize, 22);
    assert.equal(BRAND_WATERMARK.combinedWidth, 119.640625);
    assert.equal(BRAND_WATERMARK.leftOffset, 16);
    assert.equal(BRAND_WATERMARK.bottomOffset, 46);
  });

  it('keeps wordmark line box taller than font size to protect descenders', () => {
    assert.ok(BRAND_WATERMARK.wordmarkLineHeight > BRAND_WATERMARK.wordmarkFontSize);
    assert.ok(BRAND_WATERMARK.outerHeight >= BRAND_WATERMARK.wordmarkLineHeight);
  });
});
