import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { CHART_TIMEFRAMES, isChartTimeframe } from '../types/chart';
import {
  CHART_OPTIONS_INDICATOR,
  CHART_OPTIONS_TIMEFRAME_GROUPS,
  isSupportedChartSeries,
  SUPPORTED_CHART_SERIES,
  UNSUPPORTED_CHART_SERIES_LABELS,
  WEBSITE_TIMEFRAMES_OMITTED,
} from './chartOptions';
import { BINANCE_INTERVAL_BY_TIMEFRAME, PRIMARY_CHART_TIMEFRAMES } from './market';

describe('chartOptions catalog', () => {
  it('exposes only implemented chart series types', () => {
    assert.deepEqual(
      SUPPORTED_CHART_SERIES.map((item) => item.id),
      ['candles', 'bars', 'area'],
    );
    assert.equal(isSupportedChartSeries('candles'), true);
    assert.equal(isSupportedChartSeries('heikin'), false);
    assert.ok(UNSUPPORTED_CHART_SERIES_LABELS.includes('Heikin Ashi'));
  });

  it('groups only Binance-backed timeframes already in the app', () => {
    const flat = CHART_OPTIONS_TIMEFRAME_GROUPS.flatMap((group) => group.options);
    assert.deepEqual(flat, [...PRIMARY_CHART_TIMEFRAMES]);
    for (const tf of flat) {
      assert.equal(isChartTimeframe(tf), true);
      assert.ok(BINANCE_INTERVAL_BY_TIMEFRAME[tf]);
    }
    assert.deepEqual([...CHART_TIMEFRAMES], [...PRIMARY_CHART_TIMEFRAMES]);
    assert.ok(WEBSITE_TIMEFRAMES_OMITTED.includes('1s'));
    assert.ok(WEBSITE_TIMEFRAMES_OMITTED.includes('45m'));
  });

  it('describes the indicator as MA 20/44 (SMA), not EMA or V2 Alpha', () => {
    assert.equal(CHART_OPTIONS_INDICATOR.id, 'sma_20_44');
    assert.equal(CHART_OPTIONS_INDICATOR.label, 'MA 20/44');
    assert.match(CHART_OPTIONS_INDICATOR.disclosure, /SMA 20\/44/);
    assert.match(CHART_OPTIONS_INDICATOR.disclosure, /not GainzAlgo V2 Alpha/);
    assert.equal(/EMA/.test(CHART_OPTIONS_INDICATOR.label), false);
  });
});
