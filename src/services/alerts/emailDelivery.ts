import { isValidEmail } from '../../utils/alertValidation';
import {
  EMAIL_TIMEFRAME_UNSUPPORTED_MESSAGE,
  isEmailAlertTimeframeSupported,
  normalizeEmailAlertTimeframe,
} from '../../utils/emailAlertTimeframes';
import {
  resolveEmailDeliveryStatus,
  type EmailUiPhase,
} from '../../utils/emailStatus';
import {
  deliverAlertEmail,
  fetchEmailStatus,
  isEmailApiConfigured,
  requestEmailVerification,
  sendTestEmailRequest,
  type EmailRemoteStatus,
} from './emailApiClient';
import type { EmailAlertDeliveryResult } from './emailAlertDeliveryOutcome';
import type { DemoSignal } from '../../types/signals';

export type { EmailUiPhase };

export function getEmailDeliveryStatus(
  address: string | null | undefined,
  remote?: EmailRemoteStatus | null,
): {
  configured: boolean;
  verified: boolean;
  confirmationAvailable: boolean;
  phase: EmailUiPhase;
  message: string;
} {
  return resolveEmailDeliveryStatus(
    address,
    remote ?? null,
    isEmailApiConfigured(),
  );
}

export async function refreshEmailStatus(): Promise<{
  ok: boolean;
  status: EmailRemoteStatus | null;
  message: string;
}> {
  return fetchEmailStatus();
}

export async function sendConfirmationEmail(address: string): Promise<{
  ok: boolean;
  message: string;
}> {
  if (!isValidEmail(address)) {
    return { ok: false, message: 'Enter a valid email address.' };
  }
  return requestEmailVerification(address.trim());
}

export async function sendTestAlertEmail(): Promise<{
  ok: boolean;
  message: string;
}> {
  return sendTestEmailRequest();
}

export async function sendAlertEmail(options: {
  signal: DemoSignal;
  eventId: string;
}): Promise<EmailAlertDeliveryResult> {
  if (!isEmailApiConfigured()) {
    return {
      outcome: 'failed',
      terminal: false,
      duplicate: false,
      message:
        'Unable to connect to the email service. Retry in a moment — the server may be starting.',
    };
  }
  const timeframe = normalizeEmailAlertTimeframe(options.signal.timeframe);
  if (!isEmailAlertTimeframeSupported(timeframe)) {
    return {
      outcome: 'failed',
      terminal: false,
      duplicate: false,
      message: EMAIL_TIMEFRAME_UNSUPPORTED_MESSAGE,
    };
  }
  return deliverAlertEmail({
    eventId: options.eventId,
    symbol: 'BTCUSDT',
    timeframe,
    strategyId: options.signal.strategyId,
    side: options.signal.side,
    candleTime: options.signal.candleTime,
    signalPrice: options.signal.signalPrice,
    generatedAt: options.signal.generatedAt,
    isDemoStrategy: true,
    isReplay: false,
    isHistoricalBootstrap: false,
  });
}
