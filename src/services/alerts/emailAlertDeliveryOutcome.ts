/**
 * Pure mapping for POST /api/email/alerts (and related test) responses.
 * Kept free of Expo/SecureStore imports so Node tests can load it.
 *
 * Phase 09C.6C / live gainzalgo-backend contract:
 * - 200 + status "alert_accepted" → provider accepted (not inbox proof)
 * - 200 + status "duplicate" → terminal skip (not a new delivery)
 * - 200 + status "uncertain" → terminal skip (not immediately retryable)
 * - 502 + code "provider_uncertain" (test/verify) → same ambiguity policy
 * - 502/429 rejected / provider errors → failed (not success)
 * - pending is internal-only; in-flight callers receive "duplicate"
 */

export type EmailAlertDeliveryOutcome =
  | 'accepted'
  | 'duplicate'
  | 'pending'
  | 'uncertain'
  | 'failed';

export interface EmailAlertDeliveryResult {
  outcome: EmailAlertDeliveryOutcome;
  /** True when no automatic retry should run for this event. */
  terminal: boolean;
  message: string;
  duplicate: boolean;
  code?: string;
}

export type TestEmailOutcome = 'accepted' | 'duplicate' | 'uncertain' | 'failed';

export interface TestEmailResult {
  ok: boolean;
  outcome: TestEmailOutcome;
  message: string;
  code?: string;
}

const QUOTA_CODES = new Set([
  'installation_limit',
  'recipient_limit',
  'ip_limit',
  'global_limit',
  'rate_limited',
  'test_limit',
]);

const AMBIGUOUS_NETWORK_CODES = new Set([
  'timeout',
  'network_error',
  'provider_uncertain',
]);

/**
 * Maps HTTP + body status for /api/email/alerts.
 * Duplicate / pending / uncertain / provider_uncertain are never treated as
 * a fresh acceptance, and never authorize inventing a new event ID.
 */
export function resolveEmailAlertDeliveryOutcome(response: {
  ok: boolean;
  status?: number;
  data: Record<string, unknown>;
}): EmailAlertDeliveryResult {
  const status =
    typeof response.data.status === 'string' ? response.data.status : '';
  const code =
    typeof response.data.code === 'string' ? response.data.code : undefined;
  const rawMessage =
    typeof response.data.message === 'string' ? response.data.message : null;

  if (status === 'duplicate' || code === 'duplicate') {
    return {
      outcome: 'duplicate',
      terminal: true,
      duplicate: true,
      code,
      message:
        rawMessage ??
        'Alert email already recorded (duplicate) — not a new delivery.',
    };
  }

  // Internal pending is not a client success status; treat defensively.
  if (status === 'pending') {
    return {
      outcome: 'pending',
      terminal: true,
      duplicate: false,
      code,
      message:
        rawMessage ??
        'Alert email is still pending with the provider — not confirmed as delivered.',
    };
  }

  if (status === 'uncertain' || code === 'provider_uncertain') {
    return {
      outcome: 'uncertain',
      terminal: true,
      duplicate: false,
      code: code ?? 'provider_uncertain',
      message:
        rawMessage ??
        'Alert email delivery is uncertain — not confirmed as a new delivery. Do not retry immediately.',
    };
  }

  if (status === 'alert_accepted' || status === 'accepted') {
    return {
      outcome: 'accepted',
      terminal: true,
      duplicate: false,
      code,
      message:
        rawMessage ??
        'Alert email accepted by the provider (not confirmation of inbox delivery).',
    };
  }

  if (response.ok && response.data.providerAccepted === true) {
    return {
      outcome: 'accepted',
      terminal: true,
      duplicate: false,
      code,
      message:
        rawMessage ??
        'Alert email accepted by the provider (not confirmation of inbox delivery).',
    };
  }

  if (status === 'rejected') {
    return {
      outcome: 'failed',
      terminal: true,
      duplicate: false,
      code,
      message: rawMessage ?? 'Alert email was rejected by the provider.',
    };
  }

  // HTTP OK without an explicit acceptance status — legacy only.
  if (response.ok && !status) {
    return {
      outcome: 'accepted',
      terminal: true,
      duplicate: false,
      code,
      message:
        rawMessage ??
        'Alert email accepted by the provider (not confirmation of inbox delivery).',
    };
  }

  const quota = code != null && QUOTA_CODES.has(code);
  const ambiguous = code != null && AMBIGUOUS_NETWORK_CODES.has(code);

  return {
    outcome: 'failed',
    // Ambiguous transport outcomes must not drive automatic client retries.
    terminal: ambiguous || quota,
    duplicate: false,
    code,
    message:
      rawMessage ??
      (quota
        ? 'Email quota or rate limit reached. Try again later.'
        : code === 'timeout'
          ? 'Alert email timed out. Please try again later.'
          : code === 'network_error'
            ? 'Network error sending alert email.'
            : code === 'provider_uncertain'
              ? 'Alert email delivery is uncertain — not confirmed as a new delivery.'
              : 'Alert email failed.'),
  };
}

/** Maps email API outcome onto AlertEventRecord delivery status. */
export function emailOutcomeToDeliveryStatus(
  outcome: EmailAlertDeliveryOutcome,
): 'success' | 'skipped' | 'failed' {
  if (outcome === 'accepted') {
    return 'success';
  }
  if (
    outcome === 'duplicate' ||
    outcome === 'pending' ||
    outcome === 'uncertain'
  ) {
    return 'skipped';
  }
  return 'failed';
}

/**
 * Maps POST /api/email/send-test responses.
 * Never reports provider_uncertain / duplicate_test as a successful send.
 */
export function resolveTestEmailOutcome(response: {
  ok: boolean;
  status?: number;
  data: Record<string, unknown>;
}): TestEmailResult {
  const status =
    typeof response.data.status === 'string' ? response.data.status : '';
  const code =
    typeof response.data.code === 'string' ? response.data.code : undefined;
  const rawMessage =
    typeof response.data.message === 'string' ? response.data.message : null;

  if (status === 'test_accepted' || (response.ok && response.data.providerAccepted === true)) {
    return {
      ok: true,
      outcome: 'accepted',
      code,
      message:
        rawMessage ??
        'Test email accepted by the provider. Inbox delivery is not guaranteed.',
    };
  }

  if (code === 'provider_uncertain' || status === 'uncertain') {
    return {
      ok: false,
      outcome: 'uncertain',
      code: code ?? 'provider_uncertain',
      message:
        rawMessage ??
        'Test email outcome is uncertain. Do not retry immediately; check status later.',
    };
  }

  if (code === 'duplicate_test' || code === 'duplicate') {
    return {
      ok: false,
      outcome: 'duplicate',
      code,
      message:
        rawMessage ??
        'A test email was already requested recently. Wait before sending another.',
    };
  }

  if (response.ok && status === 'test_accepted') {
    return {
      ok: true,
      outcome: 'accepted',
      code,
      message:
        rawMessage ??
        'Test email accepted by the provider. Inbox delivery is not guaranteed.',
    };
  }

  return {
    ok: false,
    outcome: 'failed',
    code,
    message: rawMessage ?? 'Test email failed.',
  };
}
