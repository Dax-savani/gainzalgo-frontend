import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { COLOR_PALETTE_SWATCHES } from '../constants/chartPreferencesDefaults';
import { chartColors, colors } from '../constants/theme';
import {
  buildRenderableColorPalette,
  dedupeHexPalette,
} from './colorPalette';

describe('colorPalette', () => {
  it('removes duplicate preset colors while preserving order', () => {
    const palette = dedupeHexPalette([
      '#2EE6A8',
      '#FF4D6D',
      '#FFFFFF',
      '#2EE6A8',
      '#FF4D6D',
    ]);
    assert.deepEqual(palette, ['#2EE6A8', '#FF4D6D', '#FFFFFF']);
  });

  it('treats uppercase and lowercase hex as the same color', () => {
    const palette = dedupeHexPalette(['#2ee6a8', '#2EE6A8', '#ff4d6d']);
    assert.deepEqual(palette, ['#2EE6A8', '#FF4D6D']);
  });

  it('keeps a selected color already present in the palette once', () => {
    const palette = buildRenderableColorPalette(
      ['#2EE6A8', '#FF4D6D', '#FFFFFF'],
      ['#2EE6A8'],
    );
    assert.deepEqual(palette, ['#2EE6A8', '#FF4D6D', '#FFFFFF']);
    assert.equal(new Set(palette).size, palette.length);
  });

  it('appends a custom selected color that is not already present', () => {
    const palette = buildRenderableColorPalette(
      ['#2EE6A8', '#FF4D6D'],
      ['#ABC123'],
    );
    assert.deepEqual(palette, ['#2EE6A8', '#FF4D6D', '#ABC123']);
  });

  it('produces stable unique keys for the shipped palette constant', () => {
    const palette = dedupeHexPalette(COLOR_PALETTE_SWATCHES);
    assert.equal(palette.length, new Set(palette).size);
    assert.ok(palette.includes('#2EE6A8'));
    assert.ok(palette.includes('#FF4D6D'));
    assert.ok(palette.includes('#1BFF29'));
    assert.ok(palette.includes('#FF0000'));
    assert.ok(palette.includes('#53F445'));
    assert.ok(palette.includes('#00B822'));
  });

  it('preserves official default colors from theme tokens', () => {
    assert.equal(chartColors.upCandle, '#2EE6A8');
    assert.equal(chartColors.downCandle, '#FF4D6D');
    assert.equal(chartColors.buyMarker, '#1BFF29');
    assert.equal(chartColors.sellMarker, '#FF0000');
    assert.equal(colors.accentPrimary, '#53F445');
    assert.equal(colors.logoGreen, '#00B822');
  });
});
