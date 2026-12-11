import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createDefaultAlertRule, createEmptyAlertsConfig } from '../types/alerts';
import {
  ALERT_CROSSOVER_HINT,
  ALERT_RULE_TIMEFRAMES,
  ALERT_SAVE_HINT,
  ALERT_TIMEFRAME_HINT,
  alertRuleCountLabel,
  alertRulePresence,
  alertRulePresenceHelp,
  alertRulePresenceLabel,
  alertsSheetTitle,
  channelDestinationStatusHint,
  destinationStateLabel,
  emailDestinationState,
  isAlertTimeframeSupported,
  MAX_ALERT_RULES,
  thisChartContextLabel,
  validateAlertDraftForSave,
} from './alertPresentation';

describe('alertPresentation', () => {
  it('titles the sheet with MA 20/44 — never V2 Alpha', () => {
    const title = alertsSheetTitle();
    assert.match(title, /MA 20\/44/);
    assert.equal(/EMA/.test(title), false);
    assert.match(title, /BTC\/USDT/);
    assert.equal(title.includes('V2 Alpha'), false);
  });

  it('exposes honest single-rule counters', () => {
    assert.equal(MAX_ALERT_RULES, 1);
    assert.equal(alertRuleCountLabel(0), '0 / 1');
    assert.equal(alertRuleCountLabel(1), '1 / 1');
    assert.equal(alertRuleCountLabel(9), '1 / 1');
  });

  it('lists supported alert timeframes as chart intervals', () => {
    assert.ok(ALERT_RULE_TIMEFRAMES.includes('15m'));
    assert.equal(isAlertTimeframeSupported('15m'), true);
    assert.equal(isAlertTimeframeSupported('2h'), true);
    assert.equal(isAlertTimeframeSupported('99m'), false);
  });

  it('blocks saving delivery channels without usable destinations', () => {
    const draft = createEmptyAlertsConfig('15m');
    draft.rules[0] = {
      ...createDefaultAlertRule('15m'),
      channels: { email: true, discord: false, webhook: false },
    };
    const blocked = validateAlertDraftForSave({
      draft,
      hasEmail: false,
      hasDiscord: false,
      hasWebhook: false,
    });
    assert.equal(blocked.ok, false);

    const ok = validateAlertDraftForSave({
      draft,
      hasEmail: true,
      hasDiscord: false,
      hasWebhook: false,
    });
    assert.equal(ok.ok, true);
  });

  it('allows saving email delivery on every chart timeframe', () => {
    for (const timeframe of ALERT_RULE_TIMEFRAMES) {
      const draft = createEmptyAlertsConfig(timeframe);
      draft.rules[0] = {
        ...createDefaultAlertRule(timeframe),
        channels: { email: true, discord: false, webhook: false },
      };
      const result = validateAlertDraftForSave({
        draft,
        hasEmail: true,
        hasDiscord: false,
        hasWebhook: false,
      });
      assert.equal(result.ok, true, timeframe);
    }
  });

  it('allows email and non-email channels across chart timeframes', () => {
    const supported = createEmptyAlertsConfig('1d');
    supported.rules[0] = {
      ...createDefaultAlertRule('1d'),
      channels: { email: true, discord: false, webhook: false },
    };
    assert.equal(
      validateAlertDraftForSave({
        draft: supported,
        hasEmail: true,
        hasDiscord: false,
        hasWebhook: false,
      }).ok,
      true,
    );

    const discordOnly = createEmptyAlertsConfig('5m');
    discordOnly.rules[0] = {
      ...createDefaultAlertRule('5m'),
      channels: { email: false, discord: true, webhook: false },
    };
    assert.equal(
      validateAlertDraftForSave({
        draft: discordOnly,
        hasEmail: false,
        hasDiscord: true,
        hasWebhook: false,
      }).ok,
      true,
    );

    const webhookOn2h = createEmptyAlertsConfig('2h');
    webhookOn2h.rules[0] = {
      ...createDefaultAlertRule('2h'),
      channels: { email: false, discord: false, webhook: true },
    };
    assert.equal(
      validateAlertDraftForSave({
        draft: webhookOn2h,
        hasEmail: false,
        hasDiscord: false,
        hasWebhook: true,
      }).ok,
      true,
    );
  });

  it('allows saving a rule with no delivery channels selected', () => {
    const draft = createEmptyAlertsConfig('15m');
    draft.rules[0] = {
      ...createDefaultAlertRule('15m'),
      channels: { email: false, discord: false, webhook: false },
    };
    const result = validateAlertDraftForSave({
      draft,
      hasEmail: false,
      hasDiscord: false,
      hasWebhook: false,
    });
    assert.equal(result.ok, true);
  });

  it('distinguishes empty, enabled, and delivery-off alert presence', () => {
    assert.equal(alertRulePresence(null), 'none');
    assert.equal(alertRulePresenceLabel('none'), 'No saved alert');
    assert.match(alertRulePresenceHelp('none'), /Create one/);

    const disabled = createDefaultAlertRule('15m');
    assert.equal(alertRulePresence(disabled), 'disabled');
    assert.match(alertRulePresenceLabel('disabled'), /delivery off/i);

    const enabled = {
      ...createDefaultAlertRule('1h'),
      channels: { email: true, discord: false, webhook: false },
    };
    assert.equal(alertRulePresence(enabled), 'enabled');
    assert.equal(alertRulePresenceLabel('enabled'), 'Alert enabled');
  });

  it('labels This chart context with symbol, timeframe, and MA 20/44', () => {
    const rule = createDefaultAlertRule('15m');
    const label = thisChartContextLabel(rule);
    assert.match(label, /BTC\/USDT/);
    assert.match(label, /15m|15/);
    assert.match(label, /MA 20\/44/);
  });

  it('keeps compact foreground and completed-candle monitoring copy', () => {
    assert.match(ALERT_CROSSOVER_HINT, /completed-candle|Completed-candle/i);
    assert.match(ALERT_CROSSOVER_HINT, /MA 20\/44/);
    assert.match(ALERT_TIMEFRAME_HINT, /Foreground/i);
    assert.match(ALERT_TIMEFRAME_HINT, /timeframe/i);
    assert.match(ALERT_SAVE_HINT, /Save/i);
    assert.match(ALERT_SAVE_HINT, /Discard/i);
  });

  it('presents destination verification and configuration states', () => {
    assert.equal(
      emailDestinationState({ verified: true }),
      'verified',
    );
    assert.equal(
      emailDestinationState({ verified: false, awaitingVerification: true }),
      'awaiting_verification',
    );
    assert.equal(
      emailDestinationState({ verified: false }),
      'unconfigured',
    );
    assert.equal(destinationStateLabel('verified'), 'Verified');
    assert.equal(destinationStateLabel('configured'), 'Configured');
    assert.equal(destinationStateLabel('unconfigured'), 'Not configured');

    const hint = channelDestinationStatusHint({
      hasEmail: true,
      hasDiscord: false,
      hasWebhook: true,
    });
    assert.match(hint, /Email ✓/);
    assert.match(hint, /Discord —/);
    assert.match(hint, /Webhook ✓/);
  });
});
