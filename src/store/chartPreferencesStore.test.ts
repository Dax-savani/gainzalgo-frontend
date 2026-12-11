import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import { DEFAULT_CHART_PREFERENCES } from '../constants/chartPreferencesDefaults';
import { useChartPreferencesStore } from './chartPreferencesStore';
import { cloneChartPreferences } from '../utils/chartPreferencesValidation';

describe('chartPreferencesStore', () => {
  beforeEach(() => {
    useChartPreferencesStore.setState({
      applied: cloneChartPreferences(DEFAULT_CHART_PREFERENCES),
      draft: cloneChartPreferences(DEFAULT_CHART_PREFERENCES),
      hydrated: true,
    });
  });

  it('beginDraft copies applied into draft', () => {
    useChartPreferencesStore.getState().setApplied({
      ...DEFAULT_CHART_PREFERENCES,
      symbol: {
        ...DEFAULT_CHART_PREFERENCES.symbol,
        upColor: '#123456',
      },
    });
    useChartPreferencesStore.getState().patchDraft({
      symbol: {
        ...useChartPreferencesStore.getState().draft.symbol,
        upColor: '#654321',
      },
    });
    useChartPreferencesStore.getState().beginDraft();
    assert.equal(useChartPreferencesStore.getState().draft.symbol.upColor, '#123456');
  });

  it('cancelDraft discards unapplied changes', () => {
    useChartPreferencesStore.getState().beginDraft();
    useChartPreferencesStore.getState().patchDraft({
      statusLine: {
        ...DEFAULT_CHART_PREFERENCES.statusLine,
        showVolume: true,
      },
    });
    useChartPreferencesStore.getState().cancelDraft();
    assert.equal(useChartPreferencesStore.getState().draft.statusLine.showVolume, false);
    assert.equal(useChartPreferencesStore.getState().applied.statusLine.showVolume, false);
  });

  it('restoreDraftDefaults resets only the draft', () => {
    useChartPreferencesStore.getState().setApplied({
      ...DEFAULT_CHART_PREFERENCES,
      canvas: {
        ...DEFAULT_CHART_PREFERENCES.canvas,
        showVolume: false,
      },
    });
    useChartPreferencesStore.getState().beginDraft();
    useChartPreferencesStore.getState().restoreDraftDefaults();
    assert.equal(useChartPreferencesStore.getState().draft.canvas.showVolume, true);
    assert.equal(useChartPreferencesStore.getState().applied.canvas.showVolume, false);
  });
});
