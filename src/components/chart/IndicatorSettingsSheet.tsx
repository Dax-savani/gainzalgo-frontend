import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  colors,
  spacing,
  touchTargets,
  typography,
} from '../../constants/theme';
import { useChartPreferencesStore } from '../../store/chartPreferencesStore';
import type {
  ChartPreferences,
  MarkerSizePreference,
} from '../../types/chartPreferences';
import { SMA_FAST_PERIOD, SMA_SLOW_PERIOD } from '../../utils/sma';
import { BottomSheet } from '../ui/BottomSheet';
import {
  ColorSwatchButton,
  SettingsCheckbox,
  SettingsFooter,
  SettingsRow,
  SettingsSelect,
} from './settings/SettingsControls';

export interface IndicatorSettingsSheetProps {
  visible: boolean;
  onClose: () => void;
  onApplied?: (prefs: ChartPreferences) => void;
}

const MARKER_SIZE_OPTIONS: ReadonlyArray<{
  label: string;
  value: MarkerSizePreference;
}> = [
  { label: 'Small', value: 'small' },
  { label: 'Medium', value: 'medium' },
  { label: 'Large', value: 'large' },
];

const LINE_THICKNESS_OPTIONS: ReadonlyArray<{ label: string; value: number }> =
  [1, 2, 3, 4].map((value) => ({ label: String(value), value }));

export function IndicatorSettingsSheet({
  visible,
  onClose,
  onApplied,
}: IndicatorSettingsSheetProps) {
  const [applying, setApplying] = useState(false);
  const draft = useChartPreferencesStore((state) => state.draft);
  const beginDraft = useChartPreferencesStore((state) => state.beginDraft);
  const patchDraft = useChartPreferencesStore((state) => state.patchDraft);
  const restoreDraftDefaults = useChartPreferencesStore(
    (state) => state.restoreDraftDefaults,
  );
  const cancelDraft = useChartPreferencesStore((state) => state.cancelDraft);
  const applyDraft = useChartPreferencesStore((state) => state.applyDraft);

  useEffect(() => {
    if (visible) {
      beginDraft();
    }
  }, [beginDraft, visible]);

  const closeWithoutApplying = () => {
    cancelDraft();
    onClose();
  };

  const apply = async () => {
    if (applying) {
      return;
    }
    setApplying(true);
    try {
      const preferences = await applyDraft();
      onApplied?.(preferences);
      onClose();
    } finally {
      setApplying(false);
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={closeWithoutApplying}
      variant="indicatorSettings"
      showHandle
      scrollable
      keyboardAware
      interactiveDismiss
      testID="indicator-settings-sheet"
      header={
        <View style={styles.header}>
          <Text style={styles.title}>MA 20/44 settings</Text>
          <Pressable
            style={styles.closeButton}
            onPress={closeWithoutApplying}
            accessibilityRole="button"
            accessibilityLabel="Close indicator settings"
          >
            <Text style={styles.closeText}>Close</Text>
          </Pressable>
        </View>
      }
    >
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>INPUTS</Text>
        <SettingsRow label="Fast MA">
          <Text style={styles.readOnlyValue}>{SMA_FAST_PERIOD}</Text>
        </SettingsRow>
        <SettingsRow label="Slow MA">
          <Text style={styles.readOnlyValue}>{SMA_SLOW_PERIOD}</Text>
        </SettingsRow>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>APPEARANCE</Text>
        <SettingsRow
          label="Show MA 20"
          onPress={() =>
            patchDraft({
              indicator: {
                ...draft.indicator,
                ma20Visible: !draft.indicator.ma20Visible,
              },
            })
          }
        >
          <SettingsCheckbox value={draft.indicator.ma20Visible} />
        </SettingsRow>
        <SettingsRow label="MA 20 color">
          <ColorSwatchButton
            value={draft.indicator.ma20Color}
            onValueChange={(ma20Color) =>
              patchDraft({ indicator: { ...draft.indicator, ma20Color } })
            }
            accessibilityLabel="Choose MA 20 line color"
          />
        </SettingsRow>
        <SettingsRow label="MA 20 thickness">
          <SettingsSelect
            value={draft.indicator.ma20LineWidth}
            options={LINE_THICKNESS_OPTIONS}
            onValueChange={(ma20LineWidth) =>
              patchDraft({ indicator: { ...draft.indicator, ma20LineWidth } })
            }
            accessibilityLabel="MA 20 line thickness"
          />
        </SettingsRow>
        <SettingsRow
          label="Show MA 44"
          onPress={() =>
            patchDraft({
              indicator: {
                ...draft.indicator,
                ma44Visible: !draft.indicator.ma44Visible,
              },
            })
          }
        >
          <SettingsCheckbox value={draft.indicator.ma44Visible} />
        </SettingsRow>
        <SettingsRow label="MA 44 color">
          <ColorSwatchButton
            value={draft.indicator.ma44Color}
            onValueChange={(ma44Color) =>
              patchDraft({ indicator: { ...draft.indicator, ma44Color } })
            }
            accessibilityLabel="Choose MA 44 line color"
          />
        </SettingsRow>
        <SettingsRow label="MA 44 thickness">
          <SettingsSelect
            value={draft.indicator.ma44LineWidth}
            options={LINE_THICKNESS_OPTIONS}
            onValueChange={(ma44LineWidth) =>
              patchDraft({ indicator: { ...draft.indicator, ma44LineWidth } })
            }
            accessibilityLabel="MA 44 line thickness"
          />
        </SettingsRow>
        <SettingsRow
          label="Show buy markers"
          onPress={() =>
            patchDraft({
              indicator: {
                ...draft.indicator,
                showBuyMarkers: !draft.indicator.showBuyMarkers,
              },
            })
          }
        >
          <SettingsCheckbox value={draft.indicator.showBuyMarkers} />
        </SettingsRow>
        <SettingsRow
          label="Show sell markers"
          onPress={() =>
            patchDraft({
              indicator: {
                ...draft.indicator,
                showSellMarkers: !draft.indicator.showSellMarkers,
              },
            })
          }
        >
          <SettingsCheckbox value={draft.indicator.showSellMarkers} />
        </SettingsRow>
        <SettingsRow label="Buy color">
          <ColorSwatchButton
            value={draft.indicator.buyColor}
            onValueChange={(buyColor) =>
              patchDraft({ indicator: { ...draft.indicator, buyColor } })
            }
            accessibilityLabel="Choose buy marker color"
          />
        </SettingsRow>
        <SettingsRow label="Sell color">
          <ColorSwatchButton
            value={draft.indicator.sellColor}
            onValueChange={(sellColor) =>
              patchDraft({ indicator: { ...draft.indicator, sellColor } })
            }
            accessibilityLabel="Choose sell marker color"
          />
        </SettingsRow>
        <SettingsRow label="Marker text color">
          <ColorSwatchButton
            value={draft.indicator.markerTextColor}
            onValueChange={(markerTextColor) =>
              patchDraft({
                indicator: { ...draft.indicator, markerTextColor },
              })
            }
            accessibilityLabel="Choose marker text color"
          />
        </SettingsRow>
        <SettingsRow label="Marker size">
          <SettingsSelect
            value={draft.indicator.markerSize}
            options={MARKER_SIZE_OPTIONS}
            onValueChange={(markerSize) =>
              patchDraft({ indicator: { ...draft.indicator, markerSize } })
            }
            accessibilityLabel="Marker size"
          />
        </SettingsRow>
      </View>

      <Text style={styles.note}>
        Appearance only. These settings do not change signal calculations or
        alerts.
      </Text>

      <SettingsFooter
        onRestoreDefaults={restoreDraftDefaults}
        onCancel={closeWithoutApplying}
        onOk={() => {
          void apply();
        }}
        okDisabled={applying}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...typography.sheetTitle,
    color: colors.textWhite,
    textAlign: 'center',
  },
  closeButton: {
    position: 'absolute',
    right: 0,
    minWidth: touchTargets.min,
    minHeight: touchTargets.min,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  closeText: {
    ...typography.smallControl,
    color: colors.textInformation,
  },
  section: {
    gap: spacing[2],
  },
  sectionTitle: {
    ...typography.smallControl,
    color: colors.textMuted,
    letterSpacing: 0.4,
  },
  readOnlyValue: {
    ...typography.option,
    color: colors.textInformation,
    minWidth: 48,
    textAlign: 'right',
  },
  note: {
    ...typography.caption,
    color: colors.textMuted,
    lineHeight: 17,
  },
});
