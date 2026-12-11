import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { DEFAULT_CHART_PREFERENCES } from '../constants/chartPreferencesDefaults';
import {
  chartPreferencesEqual,
  cloneChartPreferences,
  isValidHexColor,
  normalizeHexColor,
  validateCanvasPreferences,
  validateChartPreferences,
} from './chartPreferencesValidation';

describe('chartPreferencesValidation', () => {
  it('accepts valid hex colors and normalizes shorthand', () => {
    assert.equal(isValidHexColor('#2EE6A8'), true);
    assert.equal(isValidHexColor('not-a-color'), false);
    assert.equal(normalizeHexColor('#abc'), '#AABBCC');
  });

  it('falls back to defaults for malformed preferences', () => {
    const validated = validateChartPreferences({
      symbol: { upColor: 'bad', downColor: '#FF4D6D', thinBars: 'yes' },
      canvas: { topMarginPercent: 95, bottomMarginPercent: 95 },
    });
    assert.equal(validated.symbol.upColor, DEFAULT_CHART_PREFERENCES.symbol.upColor);
    assert.equal(validated.symbol.downColor, '#FF4D6D');
    assert.equal(validated.symbol.thinBars, DEFAULT_CHART_PREFERENCES.symbol.thinBars);
    assert.ok(validated.canvas.topMarginPercent + validated.canvas.bottomMarginPercent <= 90);
  });

  it('clones preferences without sharing nested references', () => {
    const clone = cloneChartPreferences(DEFAULT_CHART_PREFERENCES);
    clone.symbol.upColor = '#FFFFFF';
    assert.notEqual(
      clone.symbol.upColor,
      DEFAULT_CHART_PREFERENCES.symbol.upColor,
    );
    assert.equal(
      chartPreferencesEqual(
        DEFAULT_CHART_PREFERENCES,
        cloneChartPreferences(DEFAULT_CHART_PREFERENCES),
      ),
      true,
    );
  });

  it('keeps watermark and background opacities in range', () => {
    const canvas = validateCanvasPreferences({
      watermarkOpacity: 4,
      backgroundImageOpacity: 0,
      rightOffsetBars: 99,
    });
    assert.equal(canvas.watermarkOpacity, 1);
    assert.equal(canvas.backgroundImageOpacity, 0.2);
    assert.equal(canvas.rightOffsetBars, 50);
  });
});
