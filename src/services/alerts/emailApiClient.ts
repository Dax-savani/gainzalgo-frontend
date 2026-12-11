import { DEMO_STRATEGY_ID } from '../../types/signals';
import {
  EMAIL_API_TIMEOUT_MS,
  resolveEmailApiBaseUrl,
} from './emailApiConfig';
import {
  resolveEmailAlertDeliveryOutcome,
  resolveTestEmailOutcome,
  type EmailAlertDeliveryResult,
} from './emailAlertDeliveryOutcome';
import {
  readInstallationCredentials,
  saveInstallationCredentials,
  type InstallationCredentials,
} from './installationAuth';

export type {
  EmailAlertDeliveryOutcome,
  EmailAlertDeliveryResult,
  TestEmailOutcome,
  TestEmailResult,
} from './emailAlertDeliveryOutcome';
export {
  emailOutcomeToDeliveryStatus,
  resolveEmailAlertDeliveryOutcome,
  resolveTestEmailOutcome,
} from './emailAlertDeliveryOutcome';

export type EmailServiceUiStatus =
  | 'service_unavailable'
  | 'not_configured'
  | 'awaiting_verification'
  | 'verified'
  | 'error';

export interface EmailRemoteStatus {
  configured: boolean;
  email: string | null;
  verified: boolean;
  verifiedAt: string | null;
  awaitingVerification: boolean;
  pendingExpiresAt: string | null;
  serviceAvailable: boolean;
}

function getApiBaseUrl(): string {
  return resolveEmailApiBaseUrl(process.env.EXPO_PUBLIC_EMAIL_API_URL);
}

function mapEmailApiMessage(
  response: { ok: boolean; status: number; data: Record<string, unknown> },
  labels: { success: string; fallback: string },
): string {
  const serverMessage =
    typeof response.data.message === 'string' ? response.data.message.trim() : '';
  if (serverMessage) {
    return serverMessage;
  }
  if (response.ok) {
    return labels.success;
  }
  const code =
    typeof response.data.code === 'string' ? response.data.code : '';
  switch (code) {
    case 'invalid_email':
      return 'Enter a valid email address.';
    case 'resend_cooldown':
      return 'Please wait before requesting another confirmation email.';
    case 'recipient_not_allowed':
      return 'This recipient is not permitted.';
    case 'rate_limited':
    case 'installation_limit':
    case 'recipient_limit':
    case 'ip_limit':
    case 'global_limit':
    case 'recipient_verify_limit':
    case 'installation_verify_limit':
    case 'ip_verify_limit':
    case 'verify_global_limit':
    case 'test_limit':
      return 'Email rate limit reached. Try again later.';
    case 'timeout':
      return 'The email service is waking up or slow to respond. Please retry in a moment.';
    case 'network_error':
    case 'service_unavailable':
      return 'Email service temporarily unavailable. Retry shortly.';
    case 'provider_uncertain':
      return 'Email provider outcome is uncertain. Do not retry immediately; check status later.';
    default:
      return labels.fallback;
  }
}

export function isEmailApiConfigured(): boolean {
  return getApiBaseUrl().length > 0;
}

async function fetchJson(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    token?: string | null;
    formUrlEncoded?: Record<string, string>;
  } = {},
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  const base = getApiBaseUrl();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), EMAIL_API_TIMEOUT_MS);
  try {
    const headers: Record<string, string> = {
      accept: 'application/json',
    };
    if (options.token) {
      headers.authorization = `Bearer ${options.token}`;
    }
    let body: string | undefined;
    if (options.formUrlEncoded) {
      headers['content-type'] = 'application/x-www-form-urlencoded';
      body = new URLSearchParams(options.formUrlEncoded).toString();
    } else if (options.body !== undefined) {
      headers['content-type'] = 'application/json';
      body = JSON.stringify(options.body);
    }

    const response = await fetch(`${base}${path}`, {
      method: options.method ?? 'GET',
      headers,
      body,
      signal: controller.signal,
    });
    const text = await response.text();
    let data: Record<string, unknown> = {};
    try {
      data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
      data = { message: text.slice(0, 160) };
    }
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    const aborted =
      error instanceof Error &&
      (error.name === 'AbortError' || /aborted/i.test(error.message));
    return {
      ok: false,
      status: 0,
      data: {
        code: aborted ? 'timeout' : 'network_error',
        message: aborted
          ? 'The email service is waking up or slow to respond. Please retry in a moment.'
          : 'Unable to reach the email service. Check your connection and retry.',
      },
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function ensureInstallationAuth(): Promise<InstallationCredentials | null> {
  const existing = await readInstallationCredentials();
  if (existing) {
    return existing;
  }
  if (!isEmailApiConfigured()) {
    return null;
  }
  const response = await fetchJson('/api/installations', { method: 'POST' });
  if (!response.ok) {
    return null;
  }
  const installationId =
    typeof response.data.installationId === 'string'
      ? response.data.installationId
      : null;
  const token =
    typeof response.data.token === 'string' ? response.data.token : null;
  if (!installationId || !token) {
    return null;
  }
  const credentials = { installationId, token };
  await saveInstallationCredentials(credentials);
  return credentials;
}

export async function fetchEmailStatus(): Promise<{
  ok: boolean;
  status: EmailRemoteStatus | null;
  message: string;
}> {
  const auth = await ensureInstallationAuth();
  if (!auth) {
    return {
      ok: false,
      status: null,
      message:
        'Unable to connect to the email service. Retry in a moment — the server may be starting.',
    };
  }

  const response = await fetchJson('/api/email/status', {
    token: auth.token,
  });
  if (!response.ok) {
    return {
      ok: false,
      status: null,
      message: String(response.data.message ?? 'Unable to load email status.'),
    };
  }

  return {
    ok: true,
    status: {
      configured: response.data.configured === true,
      email:
        typeof response.data.email === 'string' ? response.data.email : null,
      verified: response.data.verified === true,
      verifiedAt:
        typeof response.data.verifiedAt === 'string'
          ? response.data.verifiedAt
          : null,
      awaitingVerification: response.data.awaitingVerification === true,
      pendingExpiresAt:
        typeof response.data.pendingExpiresAt === 'string'
          ? response.data.pendingExpiresAt
          : null,
      serviceAvailable: true,
    },
    message: 'ok',
  };
}

export async function requestEmailVerification(email: string): Promise<{
  ok: boolean;
  message: string;
}> {
  const auth = await ensureInstallationAuth();
  if (!auth) {
    return {
      ok: false,
      message:
        'Unable to connect to the email service. Retry in a moment — the server may be starting.',
    };
  }
  const response = await fetchJson('/api/email/request-verification', {
    method: 'POST',
    token: auth.token,
    body: { email },
  });
  return {
    ok: response.ok,
    message: mapEmailApiMessage(response, {
      success: 'Confirmation email accepted by the provider.',
      fallback: 'Unable to send confirmation email.',
    }),
  };
}

export async function sendTestEmailRequest(): Promise<{
  ok: boolean;
  message: string;
}> {
  const auth = await ensureInstallationAuth();
  if (!auth) {
    return {
      ok: false,
      message:
        'Unable to connect to the email service. Retry in a moment — the server may be starting.',
    };
  }
  const response = await fetchJson('/api/email/send-test', {
    method: 'POST',
    token: auth.token,
    body: { strategyId: DEMO_STRATEGY_ID },
  });
  // Contract-aware mapping — never treat provider_uncertain as success.
  const resolved = resolveTestEmailOutcome(response);
  if (resolved.message) {
    return { ok: resolved.ok, message: resolved.message };
  }
  return {
    ok: resolved.ok,
    message: mapEmailApiMessage(response, {
      success: 'Test email accepted by the provider. Inbox delivery is not guaranteed.',
      fallback: 'Test email failed.',
    }),
  };
}

export async function removeRemoteEmailDestination(): Promise<{
  ok: boolean;
  message: string;
}> {
  const auth = await ensureInstallationAuth();
  if (!auth) {
    return {
      ok: false,
      message:
        'Unable to connect to the email service. Retry in a moment — the server may be starting.',
    };
  }
  const response = await fetchJson('/api/email/destination', {
    method: 'DELETE',
    token: auth.token,
  });
  return {
    ok: response.ok,
    message: response.ok
      ? 'Email destination removed.'
      : String(response.data.message ?? 'Unable to remove email destination.'),
  };
}

export async function deliverAlertEmail(payload: {
  eventId: string;
  symbol: 'BTCUSDT';
  timeframe: string;
  strategyId: 'sma_20_44';
  side: 'buy' | 'sell';
  candleTime: number;
  signalPrice: number;
  generatedAt: number;
  isDemoStrategy: true;
  isReplay?: false;
  isHistoricalBootstrap?: false;
}): Promise<EmailAlertDeliveryResult> {
  const auth = await ensureInstallationAuth();
  if (!auth) {
    return {
      outcome: 'failed',
      terminal: false,
      duplicate: false,
      message:
        'Unable to connect to the email service. Retry in a moment — the server may be starting.',
    };
  }
  const response = await fetchJson('/api/email/alerts', {
    method: 'POST',
    token: auth.token,
    body: payload,
  });
  return resolveEmailAlertDeliveryOutcome(response);
}
