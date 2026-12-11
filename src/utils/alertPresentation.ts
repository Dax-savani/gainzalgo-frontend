import { DEMO_STRATEGY_LABEL } from '../types/signals';
import type { AlertChannels, AlertRule, AlertsConfig } from '../types/alerts';
import type { ChartTimeframe } from '../types/chart';
import { PRIMARY_CHART_TIMEFRAMES, TIMEFRAME_LABELS } from '../constants/market';
import {
  EMAIL_TIMEFRAME_UNSUPPORTED_MESSAGE,
  isEmailAlertTimeframeSupported,
} from './emailAlertTimeframes';

/** Honest single-rule assessment scope. */
export const MAX_ALERT_RULES = 1;

/**
 * Alert rule timeframes match chart intervals. Delivery only runs in the
 * foreground when the live chart timeframe equals the saved rule timeframe.
 */
export const ALERT_RULE_TIMEFRAMES: readonly ChartTimeframe[] =
  PRIMARY_CHART_TIMEFRAMES;

/** Single compact monitoring requirement for Alerts UI. */
export const ALERT_TIMEFRAME_HINT =
  'Foreground only · chart timeframe must match the rule.';

/** Completed-candle MA 20/44 crossover — never intrabar (docs / tests). */
export const ALERT_CROSSOVER_HINT =
  'Completed-candle MA 20/44 crossovers only.';

/** Retained for tests / docs; Alerts footer no longer shows this instructional line. */
export const ALERT_SAVE_HINT =
  'Save applies this draft. Discard restores the last saved alert settings.';

export type AlertRulePresence = 'none' | 'enabled' | 'disabled';

/**
 * Single-rule presence for All alerts empty / active / silent states.
 * "disabled" = rule exists but no delivery channel is selected.
 */
export function alertRulePresence(rule: AlertRule | null): AlertRulePresence {
  if (!rule) {
    return 'none';
  }
  return ruleRequestsDelivery(rule.channels) ? 'enabled' : 'disabled';
}

export function alertRulePresenceLabel(presence: AlertRulePresence): string {
  switch (presence) {
    case 'none':
      return 'No saved alert';
    case 'enabled':
      return 'Alert enabled';
    case 'disabled':
      return 'Alert saved · delivery off';
  }
}

export function alertRulePresenceHelp(presence: AlertRulePresence): string {
  switch (presence) {
    case 'none':
      return `Create one BTC/USDT · ${DEMO_STRATEGY_LABEL} alert (max ${MAX_ALERT_RULES}).`;
    case 'enabled':
      return 'One rule only.';
    case 'disabled':
      return 'Select a delivery channel to enable.';
  }
}

export function thisChartContextLabel(
  rule: AlertRule,
  strategyLabel: string = DEMO_STRATEGY_LABEL,
): string {
  const tf = TIMEFRAME_LABELS[rule.timeframe] ?? rule.timeframe;
  return `${rule.displaySymbol} · ${tf} · ${strategyLabel}`;
}

export type DestinationSetupState =
  | 'verified'
  | 'configured'
  | 'awaiting_verification'
  | 'unconfigured';

export function emailDestinationState(options: {
  verified: boolean;
  awaitingVerification?: boolean;
  hasAddress?: boolean;
}): DestinationSetupState {
  if (options.verified) {
    return 'verified';
  }
  if (options.awaitingVerification) {
    return 'awaiting_verification';
  }
  if (options.hasAddress) {
    return 'unconfigured';
  }
  return 'unconfigured';
}

export function destinationStateLabel(state: DestinationSetupState): string {
  switch (state) {
    case 'verified':
      return 'Verified';
    case 'configured':
      return 'Configured';
    case 'awaiting_verification':
      return 'Awaiting verification';
    case 'unconfigured':
      return 'Not configured';
  }
}

/** Compact channel readiness line for This chart / All alerts chips. */
export function channelDestinationStatusHint(options: {
  hasEmail: boolean;
  hasDiscord: boolean;
  hasWebhook: boolean;
  emailAwaiting?: boolean;
}): string {
  const email = options.hasEmail
    ? 'Email ✓'
    : options.emailAwaiting
      ? 'Email …'
      : 'Email —';
  const discord = options.hasDiscord ? 'Discord ✓' : 'Discord —';
  const webhook = options.hasWebhook ? 'Webhook ✓' : 'Webhook —';
  return `${email}  ${discord}  ${webhook}`;
}

export function alertsSheetTitle(
  strategyLabel: string = DEMO_STRATEGY_LABEL,
  instrument: string = 'BTC/USDT',
): string {
  return `Alert: ${strategyLabel} on ${instrument}`;
}

export function alertRuleCountLabel(ruleCount: number): string {
  const clamped = Math.max(0, Math.min(MAX_ALERT_RULES, ruleCount));
  return `${clamped} / ${MAX_ALERT_RULES}`;
}

export function hasUsableDestination(options: {
  hasEmail: boolean;
  hasDiscord: boolean;
  hasWebhook: boolean;
}): boolean {
  return options.hasEmail || options.hasDiscord || options.hasWebhook;
}

export function ruleRequestsDelivery(channels: AlertChannels): boolean {
  return channels.email || channels.discord || channels.webhook;
}

/**
 * Reject saves that claim delivery without a usable destination for that channel.
 */
export function validateAlertDraftForSave(options: {
  draft: AlertsConfig;
  hasEmail: boolean;
  hasDiscord: boolean;
  hasWebhook: boolean;
}): { ok: true } | { ok: false; message: string } {
  const rule = options.draft.rules[0] as AlertRule | undefined;
  if (!rule) {
    return { ok: true };
  }

  if (rule.channels.email && !options.hasEmail) {
    return {
      ok: false,
      message: 'Verify an email in Destinations before enabling Email delivery.',
    };
  }
  if (rule.channels.email && !isEmailAlertTimeframeSupported(rule.timeframe)) {
    return { ok: false, message: EMAIL_TIMEFRAME_UNSUPPORTED_MESSAGE };
  }
  if (rule.channels.discord && !options.hasDiscord) {
    return {
      ok: false,
      message: 'Add a Discord webhook before enabling Discord delivery.',
    };
  }
  if (rule.channels.webhook && !options.hasWebhook) {
    return {
      ok: false,
      message: 'Add a custom webhook before enabling Webhook delivery.',
    };
  }

  if (
    ruleRequestsDelivery(rule.channels) &&
    !hasUsableDestination({
      hasEmail: options.hasEmail,
      hasDiscord: options.hasDiscord,
      hasWebhook: options.hasWebhook,
    })
  ) {
    return {
      ok: false,
      message: 'Set up where alerts go before saving delivery channels.',
    };
  }

  return { ok: true };
}

export function isAlertTimeframeSupported(value: string): value is ChartTimeframe {
  return (ALERT_RULE_TIMEFRAMES as readonly string[]).includes(value);
}
