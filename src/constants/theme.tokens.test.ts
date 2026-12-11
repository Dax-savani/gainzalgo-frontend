import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { chartAppearance } from './chartAppearance';
import { sheetVariants } from './sheets';
import {
  accentColors,
  brandColors,
  colors,
  controlHeights,
  fontFamilies,
  touchTargets,
  typography,
} from './theme';
import { fontFamilies as fontFamiliesSource } from './fonts';

describe('design system tokens', () => {
  it('uses verified brand and accent greens without confusing them', () => {
    assert.equal(brandColors.logoGreen, '#00B822');
    assert.equal(accentColors.primary, '#53F445');
    assert.equal(colors.accentGreen, '#53F445');
    assert.notEqual(brandColors.logoGreen, accentColors.primary);
    assert.notEqual(colors.accentGreen, '#54EF35');
  });

  it('keeps verified candle colors available on shared tokens', () => {
    assert.equal(colors.candleBullish, '#2EE6A8');
    assert.equal(colors.candleBearish, '#FF4D6D');
    assert.equal(chartAppearance.bullishCandle, '#2EE6A8');
    assert.equal(chartAppearance.signalBuy, '#1BFF29');
    assert.equal(chartAppearance.gridlines, '#2A2E39');
  });

  it('exposes verified typography and touch targets', () => {
    assert.equal(typography.brandWordmark.fontSize, 22);
    assert.equal(typography.sheetTitle.fontSize, 16);
    assert.equal(typography.segmented.fontSize, 11);
    assert.equal(touchTargets.min, 48);
    assert.equal(controlHeights.button, 48);
  });

  it('defines chart appearance defaults for WebView wiring', () => {
    assert.equal(chartAppearance.background, '#0A0A0D');
    assert.equal(chartAppearance.crosshairStyle, 2);
    assert.equal(chartAppearance.rightOffsetBars, 8);
    assert.equal(chartAppearance.scaleMargins.top, 0.2);
    assert.equal(chartAppearance.volumeEnabled, true);
  });

  it('defines sheet variants with verified radii', () => {
    assert.equal(sheetVariants.chartOptions.topRadius, 22);
    assert.equal(sheetVariants.drawingTools.background, '#10141E');
    assert.equal(sheetVariants.alerts.handleWidth, 100);
  });

  it('uses muted oklch handle color instead of bright gray', () => {
    assert.equal(sheetVariants.chartOptions.handleColor, '#2E2C34');
    assert.notEqual(sheetVariants.chartOptions.handleColor, '#6B7280');
  });

  it('exposes Inter family tokens for StyleSheet use', () => {
    assert.equal(fontFamilies.interRegular, 'Inter_400Regular');
    assert.equal(fontFamilies.interMedium, 'Inter_500Medium');
    assert.equal(fontFamilies.interSemiBold, 'Inter_600SemiBold');
    assert.equal(fontFamilies.interBold, 'Inter_700Bold');
    assert.equal(fontFamilies, fontFamiliesSource);
    assert.equal(typography.body.fontFamily, fontFamilies.interRegular);
    assert.equal(typography.label.fontFamily, fontFamilies.interMedium);
  });
});

