import { create } from 'zustand';

import { DEFAULT_CHART_PREFERENCES } from '../constants/chartPreferencesDefaults';
import {
  loadChartPreferences,
  saveChartPreferences,
} from '../services/chartPreferencesPersistence';
import type { ChartPreferences } from '../types/chartPreferences';
import {
  cloneChartPreferences,
  validateChartPreferences,
} from '../utils/chartPreferencesValidation';

interface ChartPreferencesState {
  applied: ChartPreferences;
  draft: ChartPreferences;
  hydrated: boolean;
  hydrate: () => Promise<void>;
  beginDraft: () => void;
  setDraft: (next: ChartPreferences) => void;
  patchDraft: (patch: Partial<ChartPreferences>) => void;
  restoreDraftDefaults: () => void;
  cancelDraft: () => void;
  applyDraft: () => Promise<ChartPreferences>;
  setApplied: (preferences: ChartPreferences) => void;
  setIndicatorMarkersVisible: (visible: boolean) => Promise<void>;
}

export const useChartPreferencesStore = create<ChartPreferencesState>(
  (set, get) => ({
    applied: cloneChartPreferences(DEFAULT_CHART_PREFERENCES),
    draft: cloneChartPreferences(DEFAULT_CHART_PREFERENCES),
    hydrated: false,

    hydrate: async () => {
      const loaded = await loadChartPreferences();
      set({
        applied: loaded,
        draft: cloneChartPreferences(loaded),
        hydrated: true,
      });
    },

    beginDraft: () => {
      set({ draft: cloneChartPreferences(get().applied) });
    },

    setDraft: (next) => {
      set({ draft: validateChartPreferences(next) });
    },

    patchDraft: (patch) => {
      const current = get().draft;
      set({
        draft: validateChartPreferences({
          ...current,
          ...patch,
          symbol: patch.symbol ? { ...current.symbol, ...patch.symbol } : current.symbol,
          statusLine: patch.statusLine
            ? { ...current.statusLine, ...patch.statusLine }
            : current.statusLine,
          scalesAndLines: patch.scalesAndLines
            ? { ...current.scalesAndLines, ...patch.scalesAndLines }
            : current.scalesAndLines,
          canvas: patch.canvas ? { ...current.canvas, ...patch.canvas } : current.canvas,
          drawings: patch.drawings
            ? { ...current.drawings, ...patch.drawings }
            : current.drawings,
          indicator: patch.indicator
            ? { ...current.indicator, ...patch.indicator }
            : current.indicator,
        }),
      });
    },

    restoreDraftDefaults: () => {
      set({ draft: cloneChartPreferences(DEFAULT_CHART_PREFERENCES) });
    },

    cancelDraft: () => {
      set({ draft: cloneChartPreferences(get().applied) });
    },

    applyDraft: async () => {
      const validated = validateChartPreferences(get().draft);
      set({
        applied: validated,
        draft: cloneChartPreferences(validated),
      });
      try {
        await saveChartPreferences(validated);
      } catch {
        // Soft-fail persistence; applied state remains in memory.
      }
      return validated;
    },

    setApplied: (preferences) => {
      const validated = validateChartPreferences(preferences);
      set({
        applied: validated,
        draft: cloneChartPreferences(validated),
      });
    },

    setIndicatorMarkersVisible: async (visible) => {
      const next = validateChartPreferences({
        ...get().applied,
        indicator: {
          ...get().applied.indicator,
          showMarkers: visible,
        },
      });
      set({
        applied: next,
        draft: cloneChartPreferences(next),
      });
      try {
        await saveChartPreferences(next);
      } catch {
        // Soft-fail persistence.
      }
    },
  }),
);
