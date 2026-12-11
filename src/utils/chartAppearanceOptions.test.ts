import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { DEFAULT_CHART_PREFERENCES } from '../constants/chartPreferencesDefaults';
import { cloneChartPreferences } from './chartPreferencesValidation';
import { buildChartAppearancePayload } from './chartAppearanceOptions';

describe('buildChartAppearancePayload', () => {
  it('maps validated preferences into bridge-safe chart options', () => {
    const prefs = cloneChartPreferences(DEFAULT_CHART_PREFERENCES);
    prefs.symbol.upColor = '#11AA22';
    prefs.symbol.pricePrecision = 2;
    prefs.canvas.showVolume = false;
    prefs.indicator.showMarkers = false;
    prefs.scalesAndLines.priceScaleMode = 'percentage';

    const payload = buildChartAppearancePayload(prefs);
    assert.equal(payload.candles.upColor, '#11AA22');
    assert.equal(payload.candles.priceFormat?.precision, 2);
    assert.equal(payload.volumeVisible, false);
    assert.equal(payload.signals.visible, false);
    assert.equal(payload.ma20.visible, false);
    assert.equal(payload.ma44.visible, false);
    assert.equal(payload.rightPriceScale.mode, 2);
    assert.equal(payload.crosshair.vertLine.style, 2);
  });

  it('maps MA 20/44 appearance defaults into the bridge payload', () => {
    const prefs = cloneChartPreferences(DEFAULT_CHART_PREFERENCES);
    const payload = buildChartAppearancePayload(prefs);
    assert.equal(payload.ma20.visible, true);
    assert.equal(payload.ma20.color, '#FACC15');
    assert.equal(payload.ma20.lineWidth, 2);
    assert.equal(payload.ma44.visible, true);
    assert.equal(payload.ma44.color, '#38BDF8');
    assert.equal(payload.ma44.lineWidth, 2);
    assert.equal(payload.signals.showBuy, true);
    assert.equal(payload.signals.showSell, true);
  });

  it('passes thinBars without implying a chart-type change', () => {
    const prefs = cloneChartPreferences(DEFAULT_CHART_PREFERENCES);
    prefs.symbol.thinBars = true;
    const payload = buildChartAppearancePayload(prefs);
    assert.equal(payload.candles.thinBars, true);
    // Chart type is controlled separately via setChartType — not this payload.
    assert.equal('chartType' in payload, false);
  });

  it('includes visible background opacity for the WebView texture layer', () => {
    const prefs = cloneChartPreferences(DEFAULT_CHART_PREFERENCES);
    prefs.canvas.backgroundImageOpacity = 0.55;
    const payload = buildChartAppearancePayload(prefs);
    assert.equal(payload.backgroundImageOpacity, 0.55);
  });
});
