import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  emailOutcomeToDeliveryStatus,
  resolveEmailAlertDeliveryOutcome,
  resolveTestEmailOutcome,
} from './emailAlertDeliveryOutcome';

describe('resolveEmailAlertDeliveryOutcome', () => {
  it('maps alert_accepted as accepted without implying inbox delivery', () => {
    const result = resolveEmailAlertDeliveryOutcome({
      ok: true,
      status: 200,
      data: {
        status: 'alert_accepted',
        providerAccepted: true,
        message: 'Alert email accepted by the provider. This is not proof of inbox delivery.',
      },
    });
    assert.equal(result.outcome, 'accepted');
    assert.equal(result.terminal, true);
    assert.equal(result.duplicate, false);
    assert.match(result.message, /provider/i);
    assert.equal(emailOutcomeToDeliveryStatus(result.outcome), 'success');
    assert.doesNotMatch(result.message, /inbox delivered|confirmed delivery/i);
  });

  it('maps duplicate as terminal skip — never newly delivered', () => {
    const result = resolveEmailAlertDeliveryOutcome({
      ok: true,
      status: 200,
      data: {
        status: 'duplicate',
        providerAccepted: false,
        message: 'Already recorded',
      },
    });
    assert.equal(result.outcome, 'duplicate');
    assert.equal(result.terminal, true);
    assert.equal(result.duplicate, true);
    assert.match(result.message, /duplicate|Already recorded/i);
    assert.equal(emailOutcomeToDeliveryStatus(result.outcome), 'skipped');
  });

  it('maps pending defensively as terminal skip — not newly delivered', () => {
    const result = resolveEmailAlertDeliveryOutcome({
      ok: true,
      data: { status: 'pending' },
    });
    assert.equal(result.outcome, 'pending');
    assert.equal(result.terminal, true);
    assert.equal(emailOutcomeToDeliveryStatus(result.outcome), 'skipped');
  });

  it('maps HTTP 200 uncertain as terminal skip — not newly delivered', () => {
    const result = resolveEmailAlertDeliveryOutcome({
      ok: true,
      status: 200,
      data: {
        status: 'uncertain',
        providerAccepted: false,
        message:
          'Email provider outcome is uncertain. The event is not immediately retryable to avoid duplicate sends.',
      },
    });
    assert.equal(result.outcome, 'uncertain');
    assert.equal(result.terminal, true);
    assert.equal(emailOutcomeToDeliveryStatus(result.outcome), 'skipped');
  });

  it('maps HTTP 502 provider_uncertain as terminal uncertain — not success', () => {
    const result = resolveEmailAlertDeliveryOutcome({
      ok: false,
      status: 502,
      data: {
        code: 'provider_uncertain',
        message:
          'Email provider outcome is uncertain. Do not retry immediately; check status later.',
      },
    });
    assert.equal(result.outcome, 'uncertain');
    assert.equal(result.terminal, true);
    assert.equal(result.code, 'provider_uncertain');
    assert.equal(emailOutcomeToDeliveryStatus(result.outcome), 'skipped');
  });

  it('maps rejected delivery as failed (not success)', () => {
    const viaStatus = resolveEmailAlertDeliveryOutcome({
      ok: true,
      data: { status: 'rejected', message: 'Provider rejected' },
    });
    assert.equal(viaStatus.outcome, 'failed');
    assert.equal(emailOutcomeToDeliveryStatus(viaStatus.outcome), 'failed');

    const via502 = resolveEmailAlertDeliveryOutcome({
      ok: false,
      status: 502,
      data: { code: 'brevo_error', message: 'Alert email was not accepted by the provider.' },
    });
    assert.equal(via502.outcome, 'failed');
    assert.equal(emailOutcomeToDeliveryStatus(via502.outcome), 'failed');
  });

  it('maps quota codes as failed without inventing a new event id', () => {
    const result = resolveEmailAlertDeliveryOutcome({
      ok: false,
      status: 429,
      data: { code: 'installation_limit', message: 'Quota exceeded' },
    });
    assert.equal(result.outcome, 'failed');
    assert.equal(result.terminal, true);
    assert.equal(result.code, 'installation_limit');
  });

  it('maps ambiguous timeout/network as failed + terminal (no auto-retry)', () => {
    const timeout = resolveEmailAlertDeliveryOutcome({
      ok: false,
      data: { code: 'timeout' },
    });
    assert.equal(timeout.outcome, 'failed');
    assert.equal(timeout.terminal, true);
    assert.equal(emailOutcomeToDeliveryStatus(timeout.outcome), 'failed');

    const network = resolveEmailAlertDeliveryOutcome({
      ok: false,
      data: { code: 'network_error' },
    });
    assert.equal(network.outcome, 'failed');
    assert.equal(network.terminal, true);
  });

  it('treats unstructured non-OK failures as failed and non-terminal', () => {
    const result = resolveEmailAlertDeliveryOutcome({
      ok: false,
      data: { message: 'quota exceeded' },
    });
    assert.equal(result.outcome, 'failed');
    assert.equal(result.terminal, false);
    assert.equal(emailOutcomeToDeliveryStatus(result.outcome), 'failed');
  });
});

describe('resolveTestEmailOutcome', () => {
  it('maps test_accepted as ok without claiming inbox delivery', () => {
    const result = resolveTestEmailOutcome({
      ok: true,
      status: 200,
      data: {
        status: 'test_accepted',
        providerAccepted: true,
        message:
          'Test email accepted by the provider. Inbox delivery is not guaranteed.',
      },
    });
    assert.equal(result.ok, true);
    assert.equal(result.outcome, 'accepted');
    assert.doesNotMatch(result.message, /successfully delivered to inbox/i);
  });

  it('maps HTTP 502 provider_uncertain as not ok', () => {
    const result = resolveTestEmailOutcome({
      ok: false,
      status: 502,
      data: {
        code: 'provider_uncertain',
        message:
          'Email provider outcome is uncertain. Do not retry immediately; check status later.',
      },
    });
    assert.equal(result.ok, false);
    assert.equal(result.outcome, 'uncertain');
    assert.match(result.message, /uncertain|Do not retry/i);
  });

  it('maps duplicate_test as not ok', () => {
    const result = resolveTestEmailOutcome({
      ok: false,
      status: 429,
      data: { code: 'duplicate_test', message: 'Wait before another test.' },
    });
    assert.equal(result.ok, false);
    assert.equal(result.outcome, 'duplicate');
  });
});
