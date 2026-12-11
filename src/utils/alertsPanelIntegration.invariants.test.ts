import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { EMAIL_ALERT_TIMEFRAMES } from './emailAlertTimeframes';
import { buildAlertEventId } from './alertDeduplication';
import { DEMO_STRATEGY_ID } from '../types/signals';
import type { DemoSignal } from '../types/signals';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Static regression guards for AlertsPanel keyboard / dismiss / Save wiring.
 */
describe('AlertsPanel integration invariants', () => {
  const panelSource = readFileSync(
    join(root, 'components/alerts/AlertsPanel.tsx'),
    'utf8',
  );

  it('keeps shared BottomSheet keyboardAware without stacking KAV', () => {
    assert.match(panelSource, /keyboardAware/);
    assert.doesNotMatch(panelSource, /KeyboardAvoidingView/);
    assert.match(panelSource, /keyboardDismissMode="none"/);
  });

  it('keeps handle-only drag dismiss (contentPullToDismiss false) and dirty gate', () => {
    assert.match(panelSource, /contentPullToDismiss=\{false\}/);
    assert.match(panelSource, /canDismiss=\{\(\) => !alerts\.dirty\}/);
    assert.match(panelSource, /interactiveDismiss/);
  });

  it('keeps Save / Discard and secure URL visibility reset token', () => {
    assert.match(panelSource, /accessibilityLabel="Save alert"/);
    assert.match(panelSource, /Discard/);
    assert.match(panelSource, /visibilityResetToken/);
    assert.match(panelSource, /DiscardChangesDialog/);
  });

  it('preserves stable event IDs and all 10 email timeframes', () => {
    assert.equal(EMAIL_ALERT_TIMEFRAMES.length, 10);
    const signal: DemoSignal = {
      side: 'buy',
      symbol: 'BTCUSDT',
      timeframe: '15m',
      strategyId: DEMO_STRATEGY_ID,
      strategyLabel: 'MA 20/44',
      candleTime: 1_700_000_000,
      signalPrice: 42000,
      generatedAt: 1_700_000_000_000,
      isDemoStrategy: true,
    };
    const a = buildAlertEventId(signal, 'rule-btcusdt-default');
    const b = buildAlertEventId(signal, 'rule-btcusdt-default');
    assert.equal(a, b);
    assert.match(a, /BTCUSDT\|15m\|sma_20_44\|buy\|1700000000\|/);
  });
});
