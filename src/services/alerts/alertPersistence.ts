import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

import { DEFAULT_TIMEFRAME } from '../../constants/market';
import {
  createEmptyAlertsConfig,
  toAlertTimeframe,
  type AlertsPersistedPublic,
} from '../../types/alerts';
import type { ChartTimeframe } from '../../types/chart';
import { parseAlertsConfig } from './alertConfigParse';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

const PUBLIC_KEY = 'gainzalgo.alerts.v1';
const SECRET_PREFIX = 'gainzalgo.alert.dest.';

export async function loadAlertsPublicState(
  fallbackTf: ChartTimeframe = toAlertTimeframe(DEFAULT_TIMEFRAME),
): Promise<AlertsPersistedPublic> {
  try {
    const raw = await AsyncStorage.getItem(PUBLIC_KEY);
    if (!raw) {
      return {
        version: 1,
        saved: createEmptyAlertsConfig(fallbackTf),
        lastEvaluated: {},
        recentEventIds: [],
      };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      return {
        version: 1,
        saved: createEmptyAlertsConfig(fallbackTf),
        lastEvaluated: {},
        recentEventIds: [],
      };
    }
    const lastEvaluated = isRecord(parsed.lastEvaluated)
      ? Object.fromEntries(
          Object.entries(parsed.lastEvaluated).filter(
            (entry): entry is [string, number] => typeof entry[1] === 'number',
          ),
        )
      : {};
    const recentEventIds = Array.isArray(parsed.recentEventIds)
      ? parsed.recentEventIds.filter(
          (item): item is string => typeof item === 'string',
        )
      : [];
    const { config, migratedLegacyStrategy } = parseAlertsConfig(
      parsed.saved,
      fallbackTf,
    );
    const state: AlertsPersistedPublic = {
      version: 1,
      saved: config,
      // Legacy EMA cursors do not apply to SMA 20/44 candles — start clean.
      lastEvaluated: migratedLegacyStrategy ? {} : lastEvaluated,
      recentEventIds,
    };
    if (migratedLegacyStrategy) {
      try {
        await saveAlertsPublicState(state);
      } catch {
        // Non-fatal — migration re-runs on next load until a save succeeds.
      }
    }
    return state;
  } catch {
    return {
      version: 1,
      saved: createEmptyAlertsConfig(fallbackTf),
      lastEvaluated: {},
      recentEventIds: [],
    };
  }
}

export async function saveAlertsPublicState(
  state: AlertsPersistedPublic,
): Promise<void> {
  await AsyncStorage.setItem(PUBLIC_KEY, JSON.stringify(state));
}

export function destinationSecretKey(destinationId: string): string {
  return `${SECRET_PREFIX}${destinationId}`;
}

export async function saveDestinationSecret(
  destinationId: string,
  url: string,
): Promise<string> {
  const key = destinationSecretKey(destinationId);
  await SecureStore.setItemAsync(key, url.trim());
  return key;
}

export async function readDestinationSecret(
  destinationId: string,
): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(destinationSecretKey(destinationId));
  } catch {
    return null;
  }
}

export async function deleteDestinationSecret(
  destinationId: string,
): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(destinationSecretKey(destinationId));
  } catch {
    // Ignore missing keys.
  }
}
