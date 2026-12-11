import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  CHART_PREFERENCES_STORAGE_KEY,
  CHART_PREFERENCES_VERSION,
  DEFAULT_CHART_PREFERENCES,
} from '../constants/chartPreferencesDefaults';
import type { ChartPreferences } from '../types/chartPreferences';
import {
  cloneChartPreferences,
  validateChartPreferences,
} from '../utils/chartPreferencesValidation';

export interface PersistedChartPreferencesEnvelope {
  version: typeof CHART_PREFERENCES_VERSION;
  preferences: ChartPreferences;
  updatedAt: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parsePersistedChartPreferences(
  raw: string | null,
): ChartPreferences {
  if (!raw) {
    return cloneChartPreferences(DEFAULT_CHART_PREFERENCES);
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      return cloneChartPreferences(DEFAULT_CHART_PREFERENCES);
    }

    // Accept both enveloped and bare preference objects from migrations.
    const payload = isRecord(parsed.preferences) ? parsed.preferences : parsed;
    return validateChartPreferences(payload);
  } catch {
    return cloneChartPreferences(DEFAULT_CHART_PREFERENCES);
  }
}

export async function loadChartPreferences(): Promise<ChartPreferences> {
  try {
    const raw = await AsyncStorage.getItem(CHART_PREFERENCES_STORAGE_KEY);
    return parsePersistedChartPreferences(raw);
  } catch {
    return cloneChartPreferences(DEFAULT_CHART_PREFERENCES);
  }
}

export async function saveChartPreferences(
  preferences: ChartPreferences,
): Promise<void> {
  const validated = validateChartPreferences(preferences);
  const envelope: PersistedChartPreferencesEnvelope = {
    version: CHART_PREFERENCES_VERSION,
    preferences: validated,
    updatedAt: Date.now(),
  };
  await AsyncStorage.setItem(
    CHART_PREFERENCES_STORAGE_KEY,
    JSON.stringify(envelope),
  );
}

export async function clearChartPreferences(): Promise<void> {
  await AsyncStorage.removeItem(CHART_PREFERENCES_STORAGE_KEY);
}
