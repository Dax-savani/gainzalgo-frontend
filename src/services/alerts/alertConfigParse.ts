import {
  createEmptyAlertsConfig,
  toAlertTimeframe,
  type AlertRule,
  type AlertsConfig,
  type DestinationKind,
} from '../../types/alerts';
import type { ChartTimeframe } from '../../types/chart';
import { isChartTimeframe } from '../../types/chart';
import { DEMO_STRATEGY_ID, type AlertSignalFilter } from '../../types/signals';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export interface ParsedAlertsConfig {
  config: AlertsConfig;
  /**
   * True when at least one persisted rule predated SMA 20/44 (legacy
   * `demo-ema-9-21` or unknown strategy) and was migrated + disarmed.
   */
  migratedLegacyStrategy: boolean;
}

/**
 * Parses persisted alert config.
 *
 * Legacy EMA 9/21 migration: any persisted rule whose strategyId is not
 * `sma_20_44` is moved to `sma_20_44` AND has all delivery channels
 * (email/discord/webhook) disarmed, because the user never opted in to the new
 * SMA 20/44 signals. Email address, destinations, and secretKeys are preserved.
 * Rules already on `sma_20_44` keep their channels untouched (idempotent).
 */
export function parseAlertsConfig(
  value: unknown,
  fallbackTf: ChartTimeframe,
): ParsedAlertsConfig {
  if (!isRecord(value) || value.version !== 1) {
    return {
      config: createEmptyAlertsConfig(fallbackTf),
      migratedLegacyStrategy: false,
    };
  }
  const rules = Array.isArray(value.rules) ? value.rules : [];
  let migratedLegacyStrategy = false;
  const normalizedRules: AlertRule[] = rules
    .filter(isRecord)
    .map((rule, index) => {
      const timeframe =
        typeof rule.timeframe === 'string' && isChartTimeframe(rule.timeframe)
          ? rule.timeframe
          : toAlertTimeframe(fallbackTf);
      const side: AlertSignalFilter =
        rule.side === 'buy' || rule.side === 'sell' || rule.side === 'both'
          ? rule.side
          : 'both';
      const channels = isRecord(rule.channels) ? rule.channels : {};
      const isLegacyStrategy = rule.strategyId !== DEMO_STRATEGY_ID;
      if (isLegacyStrategy) {
        migratedLegacyStrategy = true;
      }
      return {
        id: typeof rule.id === 'string' ? rule.id : `rule-${index}`,
        symbol: 'BTCUSDT' as const,
        displaySymbol: 'BTC/USDT' as const,
        timeframe,
        strategyId: DEMO_STRATEGY_ID,
        side,
        channels: isLegacyStrategy
          ? { email: false, discord: false, webhook: false }
          : {
              email: channels.email === true,
              discord: channels.discord === true,
              webhook: channels.webhook === true,
            },
      };
    })
    // Single-pair demo: keep at most one BTC/USDT rule.
    .slice(0, 1);

  const destinations = Array.isArray(value.destinations)
    ? value.destinations
        .filter(isRecord)
        .map((item, index) => ({
          id: typeof item.id === 'string' ? item.id : `dest-${index}`,
          kind:
            item.kind === 'discord' || item.kind === 'webhook'
              ? (item.kind as DestinationKind)
              : ('webhook' as DestinationKind),
          label: typeof item.label === 'string' ? item.label : 'destination',
          createdAt:
            typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
        }))
    : [];

  const email =
    isRecord(value.email) && typeof value.email.address === 'string'
      ? {
          address: value.email.address,
          verified: false,
          confirmationAvailable: false,
        }
      : null;

  const secretKeys = isRecord(value.secretKeys)
    ? Object.fromEntries(
        Object.entries(value.secretKeys).filter(
          (entry): entry is [string, string] => typeof entry[1] === 'string',
        ),
      )
    : {};

  return {
    config: {
      version: 1,
      rules:
        normalizedRules.length > 0
          ? normalizedRules
          : createEmptyAlertsConfig(toAlertTimeframe(fallbackTf)).rules,
      destinations,
      email,
      secretKeys,
    },
    migratedLegacyStrategy,
  };
}
