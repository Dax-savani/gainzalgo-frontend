import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { CHART_TIMEFRAMES } from '../types/chart';
import {
  EMAIL_ALERT_TIMEFRAMES,
  isEmailAlertTimeframeSupported,
  normalizeEmailAlertTimeframe,
} from './emailAlertTimeframes';

describe('emailAlertTimeframes', () => {
  it('supports all 10 chart timeframes for email', () => {
    assert.deepEqual([...EMAIL_ALERT_TIMEFRAMES], [...CHART_TIMEFRAMES]);
    assert.equal(EMAIL_ALERT_TIMEFRAMES.length, 10);
    for (const tf of CHART_TIMEFRAMES) {
      assert.equal(isEmailAlertTimeframeSupported(tf), true, tf);
    }
  });

  it('normalizes display labels 1D and 1W to wire format', () => {
    assert.equal(normalizeEmailAlertTimeframe('1D'), '1d');
    assert.equal(normalizeEmailAlertTimeframe('1W'), '1w');
    assert.equal(normalizeEmailAlertTimeframe('15m'), '15m');
    assert.equal(normalizeEmailAlertTimeframe(' 4h '), '4h');
    assert.equal(normalizeEmailAlertTimeframe('3m'), '3m');
    assert.equal(normalizeEmailAlertTimeframe('2h'), '2h');
  });

  it('accepts every chart timeframe plus 1D/1W display labels', () => {
    const labels = [...CHART_TIMEFRAMES, '1D', '1W'] as const;
    for (const tf of labels) {
      assert.equal(isEmailAlertTimeframeSupported(tf), true, tf);
      assert.ok(
        (EMAIL_ALERT_TIMEFRAMES as readonly string[]).includes(
          normalizeEmailAlertTimeframe(tf),
        ),
        tf,
      );
    }
  });

  it('rejects unknown timeframes that are not chart intervals', () => {
    for (const tf of ['', '1M', '45m', 'foo', '12h']) {
      assert.equal(isEmailAlertTimeframeSupported(tf), false, tf);
    }
  });

  it('produces backend wire timeframes suitable for email payloads', () => {
    const wire = CHART_TIMEFRAMES.map((tf) => normalizeEmailAlertTimeframe(tf));
    assert.deepEqual(wire, [
      '1m',
      '3m',
      '5m',
      '15m',
      '30m',
      '1h',
      '2h',
      '4h',
      '1d',
      '1w',
    ]);
    assert.equal(normalizeEmailAlertTimeframe('1D'), '1d');
    assert.equal(normalizeEmailAlertTimeframe('1W'), '1w');
  });
});
