import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { DEFAULT_CHART_PREFERENCES } from '../constants/chartPreferencesDefaults';
import { parsePersistedChartPreferences } from './chartPreferencesPersistence';

describe('chartPreferencesPersistence', () => {
  it('returns defaults for null or invalid JSON', () => {
    assert.deepEqual(
      parsePersistedChartPreferences(null).statusLine,
      DEFAULT_CHART_PREFERENCES.statusLine,
    );
    assert.deepEqual(
      parsePersistedChartPreferences('{not-json').symbol.upColor,
      DEFAULT_CHART_PREFERENCES.symbol.upColor,
    );
  });

  it('migrates enveloped and bare preference payloads', () => {
    const bare = parsePersistedChartPreferences(
      JSON.stringify({
        symbol: { upColor: '#112233', downColor: '#445566' },
      }),
    );
    assert.equal(bare.symbol.upColor, '#112233');
    assert.equal(bare.statusLine.showOhlc, true);

    const enveloped = parsePersistedChartPreferences(
      JSON.stringify({
        version: 1,
        preferences: {
          statusLine: { showVolume: true, showTimeframe: false },
        },
        updatedAt: 1,
      }),
    );
    assert.equal(enveloped.statusLine.showVolume, true);
    assert.equal(enveloped.statusLine.showTimeframe, false);
    assert.equal(enveloped.statusLine.showOhlc, true);
  });

  it('initializes MA 20/44 appearance defaults when migrating pre-SMA prefs', () => {
    const migrated = parsePersistedChartPreferences(
      JSON.stringify({
        version: 1,
        preferences: {
          indicator: {
            showMarkers: true,
            buyColor: '#1BFF29',
            sellColor: '#FF0000',
            markerTextColor: '#FFFFFF',
            markerSize: 'large',
          },
        },
        updatedAt: 1,
      }),
    );
    assert.equal(migrated.indicator.ma20Visible, true);
    assert.equal(migrated.indicator.ma20Color, '#FACC15');
    assert.equal(migrated.indicator.ma20LineWidth, 2);
    assert.equal(migrated.indicator.ma44Visible, true);
    assert.equal(migrated.indicator.ma44Color, '#38BDF8');
    assert.equal(migrated.indicator.ma44LineWidth, 2);
    assert.equal(migrated.indicator.showBuyMarkers, true);
    assert.equal(migrated.indicator.showSellMarkers, true);
    // Unrelated marker colors preserved.
    assert.equal(migrated.indicator.buyColor, '#1BFF29');
    assert.equal(migrated.indicator.sellColor, '#FF0000');
  });
});
