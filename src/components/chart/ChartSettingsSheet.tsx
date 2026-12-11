import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  colors,
  radii,
  spacing,
  touchTargets,
  typography,
} from '../../constants/theme';
import { useChartPreferencesStore } from '../../store/chartPreferencesStore';
import type {
  ChartPreferences,
  ChartPreferencesTabId,
  CrosshairLineStyle,
  DrawingLineStyle,
  PriceScaleModePreference,
} from '../../types/chartPreferences';
import { BottomSheet } from '../ui/BottomSheet';
import {
  ColorSwatchButton,
  SettingsCheckbox,
  SettingsFooter,
  SettingsRow,
  SettingsSelect,
} from './settings/SettingsControls';

export interface ChartSettingsSheetProps {
  visible: boolean;
  onClose: () => void;
  onApplied?: (prefs: ChartPreferences) => void;
  /** Immediate action: re-enable price auto-scale after manual zoom. */
  onResetPriceScale?: () => void;
}

const TABS: ReadonlyArray<{ id: ChartPreferencesTabId; label: string }> = [
  { id: 'symbol', label: 'Symbol' },
  { id: 'statusLine', label: 'Status line' },
  { id: 'scalesAndLines', label: 'Scales and lines' },
  { id: 'canvas', label: 'Canvas' },
  { id: 'drawings', label: 'Drawings' },
];

const PRECISION_OPTIONS = [
  { label: 'Default', value: null },
  ...Array.from({ length: 9 }, (_, value) => ({
    label: String(value),
    value,
  })),
] as const;

const SCALE_MODE_OPTIONS: ReadonlyArray<{
  label: string;
  value: PriceScaleModePreference;
}> = [
  { label: 'Normal', value: 'normal' },
  { label: 'Percentage', value: 'percentage' },
  { label: 'Indexed to 100', value: 'indexedTo100' },
];

const LINE_STYLE_OPTIONS: ReadonlyArray<{
  label: string;
  value: DrawingLineStyle;
}> = [
  { label: 'Solid', value: 'solid' },
  { label: 'Dashed', value: 'dashed' },
  { label: 'Dotted', value: 'dotted' },
];

const CROSSHAIR_STYLE_OPTIONS: ReadonlyArray<{
  label: string;
  value: CrosshairLineStyle;
}> = LINE_STYLE_OPTIONS;

const LINE_WIDTH_OPTIONS = [1, 2, 3, 4].map((value) => ({
  label: String(value),
  value,
}));

function NumberControl({
  value,
  onChange,
  label,
  decimal = false,
}: {
  value: number;
  onChange: (value: number) => void;
  label: string;
  decimal?: boolean;
}) {
  const [text, setText] = useState(String(value));

  useEffect(() => {
    setText(String(value));
  }, [value]);

  const commit = () => {
    const next = Number(text);
    if (text.trim() !== '' && Number.isFinite(next)) {
      onChange(next);
    } else {
      setText(String(value));
    }
  };

  return (
    <TextInput
      value={text}
      onChangeText={setText}
      onBlur={commit}
      onSubmitEditing={commit}
      keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
      selectTextOnFocus
      style={styles.numberInput}
      accessibilityLabel={label}
    />
  );
}

export function ChartSettingsSheet({
  visible,
  onClose,
  onResetPriceScale,
  onApplied,
}: ChartSettingsSheetProps) {
  const [activeTab, setActiveTab] = useState<ChartPreferencesTabId>('symbol');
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
      setActiveTab('symbol');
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

  const symbolContent = (
    <View style={styles.section}>
      <SettingsRow label="Up color">
        <ColorSwatchButton
          value={draft.symbol.upColor}
          onValueChange={(upColor) =>
            patchDraft({ symbol: { ...draft.symbol, upColor } })
          }
          accessibilityLabel="Choose up color"
        />
      </SettingsRow>
      <SettingsRow label="Down color">
        <ColorSwatchButton
          value={draft.symbol.downColor}
          onValueChange={(downColor) =>
            patchDraft({ symbol: { ...draft.symbol, downColor } })
          }
          accessibilityLabel="Choose down color"
        />
      </SettingsRow>
      <SettingsRow
        label="Thin bars"
        info="Applies only when the chart type is Bars. Does not switch Candles or Area to Bars."
        onPress={() =>
          patchDraft({
            symbol: { ...draft.symbol, thinBars: !draft.symbol.thinBars },
          })
        }
      >
        <SettingsCheckbox value={draft.symbol.thinBars} />
      </SettingsRow>
      <SettingsRow label="Precision">
        <SettingsSelect
          value={draft.symbol.pricePrecision}
          options={PRECISION_OPTIONS}
          onValueChange={(pricePrecision) =>
            patchDraft({ symbol: { ...draft.symbol, pricePrecision } })
          }
          accessibilityLabel="Price precision"
        />
      </SettingsRow>
    </View>
  );

  const statusLineContent = (
    <View style={styles.section}>
      {(
        [
          ['showTimeframe', 'Timeframe'],
          ['showOhlc', 'OHLC values'],
          ['showBarChange', 'Bar change'],
          ['showVolume', 'Volume'],
        ] as const
      ).map(([key, label]) => (
        <SettingsRow
          key={key}
          label={label}
          onPress={() =>
            patchDraft({
              statusLine: {
                ...draft.statusLine,
                [key]: !draft.statusLine[key],
              },
            })
          }
        >
          <SettingsCheckbox value={draft.statusLine[key]} />
        </SettingsRow>
      ))}
    </View>
  );

  const scalesContent = (
    <View style={styles.section}>
      <Text style={styles.note}>
        These controls are adaptations for TradingView Lightweight Charts.
      </Text>
      <SettingsRow
        label="Price scale"
        onPress={() =>
          patchDraft({
            scalesAndLines: {
              ...draft.scalesAndLines,
              showPriceScale: !draft.scalesAndLines.showPriceScale,
            },
          })
        }
      >
        <SettingsCheckbox value={draft.scalesAndLines.showPriceScale} />
      </SettingsRow>
      <SettingsRow
        label="Current price line"
        onPress={() =>
          patchDraft({
            scalesAndLines: {
              ...draft.scalesAndLines,
              showCurrentPriceLine:
                !draft.scalesAndLines.showCurrentPriceLine,
            },
          })
        }
      >
        <SettingsCheckbox value={draft.scalesAndLines.showCurrentPriceLine} />
      </SettingsRow>
      <SettingsRow label="Price scale mode">
        <SettingsSelect
          value={draft.scalesAndLines.priceScaleMode}
          options={SCALE_MODE_OPTIONS}
          onValueChange={(priceScaleMode) =>
            patchDraft({
              scalesAndLines: { ...draft.scalesAndLines, priceScaleMode },
            })
          }
          accessibilityLabel="Price scale mode"
        />
      </SettingsRow>
      <SettingsRow
        label="Auto scale price"
        info="Fits visible candles after manual price-axis zoom. Double-tap the price scale also resets when supported."
        onPress={() => {
          onResetPriceScale?.();
        }}
      >
        <Text style={styles.actionHint}>Reset</Text>
      </SettingsRow>
      <SettingsRow
        label="Crosshair"
        onPress={() =>
          patchDraft({
            scalesAndLines: {
              ...draft.scalesAndLines,
              showCrosshair: !draft.scalesAndLines.showCrosshair,
            },
          })
        }
      >
        <SettingsCheckbox value={draft.scalesAndLines.showCrosshair} />
      </SettingsRow>
    </View>
  );

  const canvasContent = (
    <View style={styles.section}>
      <SettingsRow
        label="Volume"
        onPress={() =>
          patchDraft({
            canvas: { ...draft.canvas, showVolume: !draft.canvas.showVolume },
          })
        }
      >
        <SettingsCheckbox value={draft.canvas.showVolume} />
      </SettingsRow>
      <SettingsRow
        label="Vertical grid"
        onPress={() =>
          patchDraft({
            canvas: {
              ...draft.canvas,
              showVerticalGrid: !draft.canvas.showVerticalGrid,
            },
          })
        }
      >
        <SettingsCheckbox value={draft.canvas.showVerticalGrid} />
      </SettingsRow>
      <SettingsRow label="Vertical grid color">
        <ColorSwatchButton
          value={draft.canvas.verticalGridColor}
          onValueChange={(verticalGridColor) =>
            patchDraft({ canvas: { ...draft.canvas, verticalGridColor } })
          }
          accessibilityLabel="Choose vertical grid color"
        />
      </SettingsRow>
      <SettingsRow
        label="Horizontal grid"
        onPress={() =>
          patchDraft({
            canvas: {
              ...draft.canvas,
              showHorizontalGrid: !draft.canvas.showHorizontalGrid,
            },
          })
        }
      >
        <SettingsCheckbox value={draft.canvas.showHorizontalGrid} />
      </SettingsRow>
      <SettingsRow label="Horizontal grid color">
        <ColorSwatchButton
          value={draft.canvas.horizontalGridColor}
          onValueChange={(horizontalGridColor) =>
            patchDraft({ canvas: { ...draft.canvas, horizontalGridColor } })
          }
          accessibilityLabel="Choose horizontal grid color"
        />
      </SettingsRow>
      <SettingsRow label="Crosshair color">
        <ColorSwatchButton
          value={draft.canvas.crosshairColor}
          onValueChange={(crosshairColor) =>
            patchDraft({ canvas: { ...draft.canvas, crosshairColor } })
          }
          accessibilityLabel="Choose crosshair color"
        />
      </SettingsRow>
      <SettingsRow label="Crosshair style">
        <SettingsSelect
          value={draft.canvas.crosshairStyle}
          options={CROSSHAIR_STYLE_OPTIONS}
          onValueChange={(crosshairStyle) =>
            patchDraft({ canvas: { ...draft.canvas, crosshairStyle } })
          }
          accessibilityLabel="Crosshair style"
        />
      </SettingsRow>
      <SettingsRow label="Top margin (%)">
        <NumberControl
          value={draft.canvas.topMarginPercent}
          onChange={(topMarginPercent) =>
            patchDraft({ canvas: { ...draft.canvas, topMarginPercent } })
          }
          label="Top margin percentage"
        />
      </SettingsRow>
      <SettingsRow label="Bottom margin (%)">
        <NumberControl
          value={draft.canvas.bottomMarginPercent}
          onChange={(bottomMarginPercent) =>
            patchDraft({ canvas: { ...draft.canvas, bottomMarginPercent } })
          }
          label="Bottom margin percentage"
        />
      </SettingsRow>
      <SettingsRow label="Right offset (bars)">
        <NumberControl
          value={draft.canvas.rightOffsetBars}
          onChange={(rightOffsetBars) =>
            patchDraft({ canvas: { ...draft.canvas, rightOffsetBars } })
          }
          label="Right offset bars"
        />
      </SettingsRow>
      <SettingsRow label="Watermark opacity">
        <NumberControl
          value={draft.canvas.watermarkOpacity}
          onChange={(watermarkOpacity) =>
            patchDraft({ canvas: { ...draft.canvas, watermarkOpacity } })
          }
          label="Watermark opacity"
          decimal
        />
      </SettingsRow>
      <SettingsRow label="Background image opacity">
        <NumberControl
          value={draft.canvas.backgroundImageOpacity}
          onChange={(backgroundImageOpacity) =>
            patchDraft({ canvas: { ...draft.canvas, backgroundImageOpacity } })
          }
          label="Background image opacity"
          decimal
        />
      </SettingsRow>
    </View>
  );

  const drawingsContent = (
    <View style={styles.section}>
      <Text style={styles.note}>Applies to newly created drawings.</Text>
      <SettingsRow label="Default color">
        <ColorSwatchButton
          value={draft.drawings.color}
          onValueChange={(color) =>
            patchDraft({ drawings: { ...draft.drawings, color } })
          }
          accessibilityLabel="Choose default drawing color"
        />
      </SettingsRow>
      <SettingsRow label="Line width">
        <SettingsSelect
          value={draft.drawings.lineWidth}
          options={LINE_WIDTH_OPTIONS}
          onValueChange={(lineWidth) =>
            patchDraft({ drawings: { ...draft.drawings, lineWidth } })
          }
          accessibilityLabel="Drawing line width"
        />
      </SettingsRow>
      <SettingsRow label="Opacity">
        <NumberControl
          value={draft.drawings.opacity}
          onChange={(opacity) =>
            patchDraft({ drawings: { ...draft.drawings, opacity } })
          }
          label="Drawing opacity"
          decimal
        />
      </SettingsRow>
      <SettingsRow label="Line style">
        <SettingsSelect
          value={draft.drawings.lineStyle}
          options={LINE_STYLE_OPTIONS}
          onValueChange={(lineStyle) =>
            patchDraft({ drawings: { ...draft.drawings, lineStyle } })
          }
          accessibilityLabel="Drawing line style"
        />
      </SettingsRow>
    </View>
  );

  const tabContent: Record<ChartPreferencesTabId, React.ReactNode> = {
    symbol: symbolContent,
    statusLine: statusLineContent,
    scalesAndLines: scalesContent,
    canvas: canvasContent,
    drawings: drawingsContent,
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={closeWithoutApplying}
      variant="chartSettings"
      showHandle
      scrollable
      keyboardAware
      interactiveDismiss
      testID="chart-settings-sheet"
      header={
        <View style={styles.header}>
          <Text style={styles.title}>Chart settings</Text>
          <Pressable
            style={styles.closeButton}
            onPress={closeWithoutApplying}
            accessibilityRole="button"
            accessibilityLabel="Close chart settings"
          >
            <Text style={styles.closeText}>Close</Text>
          </Pressable>
        </View>
      }
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabs}
      >
        {TABS.map((tab) => {
          const selected = tab.id === activeTab;
          return (
            <Pressable
              key={tab.id}
              style={[styles.tab, selected && styles.tabSelected]}
              onPress={() => setActiveTab(tab.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected }}
            >
              <Text style={[styles.tabText, selected && styles.tabTextSelected]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {tabContent[activeTab]}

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
  tabs: {
    gap: spacing[6],
    paddingVertical: spacing[4],
  },
  tab: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[12],
    borderRadius: radii.lg,
  },
  tabSelected: {
    backgroundColor: 'rgba(83,244,69,0.15)',
  },
  tabText: {
    fontFamily: typography.option.fontFamily,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    color: colors.textInformation,
  },
  tabTextSelected: {
    color: colors.accentPrimary,
  },
  section: {
    gap: spacing[2],
  },
  note: {
    ...typography.caption,
    color: colors.textMuted,
    lineHeight: 17,
    marginBottom: spacing[4],
  },
  actionHint: {
    ...typography.smallControl,
    color: colors.accentPrimary,
    fontWeight: '600',
  },
  numberInput: {
    width: 96,
    height: 44,
    paddingHorizontal: spacing[12],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.fieldBackground,
    color: colors.textPrimary,
    textAlign: 'right',
    ...typography.option,
  },
});
