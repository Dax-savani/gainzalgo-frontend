import { CHART_TIMEFRAMES } from '../types/chart';

/**
 * Timeframes accepted by the email alert backend (wire format).
 * Matches all chart intervals; daily/weekly must be lowercase on the wire.
 */
export const EMAIL_ALERT_TIMEFRAMES = CHART_TIMEFRAMES;

export type EmailAlertTimeframe = (typeof EMAIL_ALERT_TIMEFRAMES)[number];

/** Human-readable list for rare invalid-input messages. */
export const EMAIL_ALERT_TIMEFRAMES_LABEL =
  '1m, 3m, 5m, 15m, 30m, 1h, 2h, 4h, 1D, 1W';

/**
 * Normalizes chart labels to the email wire format.
 * "1D" → "1d", "1W" → "1w". Other values are trimmed and returned as-is.
 */
export function normalizeEmailAlertTimeframe(value: string): string {
  const trimmed = value.trim();
  if (trimmed === '1D') {
    return '1d';
  }
  if (trimmed === '1W') {
    return '1w';
  }
  return trimmed;
}

export function isEmailAlertTimeframeSupported(
  value: string,
): value is EmailAlertTimeframe {
  return (EMAIL_ALERT_TIMEFRAMES as readonly string[]).includes(
    normalizeEmailAlertTimeframe(value),
  );
}

/** Used only when a non-chart / unknown timeframe reaches email delivery. */
export const EMAIL_TIMEFRAME_UNSUPPORTED_MESSAGE =
  'Choose a valid chart timeframe for email alerts.';
