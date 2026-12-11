import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ElementRef,
} from 'react';
import {
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import {
  Bell,
  ChartArea,
  ChartCandlestick,
  ChartNoAxesColumn,
  Check,
  CircleHelp,
  History,
  Search,
  Settings,
  type LucideIcon,
} from 'lucide-react-native';

import {
  CHART_OPTIONS_INDICATOR,
  CHART_OPTIONS_TIMEFRAME_GROUPS,
  SUPPORTED_CHART_SERIES,
  timeframeOptionLabel,
} from '../../constants/chartOptions';
import {
  colors,
  iconSizes,
  radii,
  spacing,
  touchTargets,
  typography,
} from '../../constants/theme';
import type { ChartSeriesType, ChartTimeframe } from '../../types/chart';
import {
  resolveChartOptionsScrollY,
  shouldScrollChartOptionsToTimeframe,
  type ChartOptionsSection,
} from '../../utils/chartOptionsNavigation';
import {
  getTimeframeGridMetrics,
  TIMEFRAME_GRID_GAP,
  TIMEFRAME_TILE_MIN_HEIGHT,
} from '../../utils/timeframeGridLayout';
import { BottomSheet } from '../ui/BottomSheet';
import { SectionHeading } from '../ui/SectionHeading';

export interface ChartOptionsSheetProps {
  visible: boolean;
  onClose: () => void;
  /**
   * Landing section when the sheet opens.
   * `top` = full Chart options from the three-dot menu;
   * `timeframe` = OHLC timeframe shortcut scrolled to TIMEFRAME.
   */
  initialSection?: ChartOptionsSection;
  selectedTimeframe: ChartTimeframe;
  onSelectTimeframe: (timeframe: ChartTimeframe) => void;
  timeframeDisabled?: boolean;
  chartType: ChartSeriesType;
  onSelectChartType: (type: ChartSeriesType) => void;
  indicatorsVisible: boolean;
  onToggleIndicatorsVisible: () => void;
  indicatorToolbarVisible: boolean;
  onShowIndicatorToolbar: () => void;
  onOpenAlerts: () => void;
  onOpenReplay: () => void;
  replayActive?: boolean;
  onOpenStrategyInfo: () => void;
  onOpenChartSettings: () => void;
  onOpenIndicatorSettings: () => void;
}

const GAINZALGO_HELP_URL = 'https://gainzalgo.com/charts';

const CHART_TYPE_ICONS: Record<ChartSeriesType, LucideIcon> = {
  candles: ChartCandlestick,
  bars: ChartNoAxesColumn,
  area: ChartArea,
};

/** Selected fill ≈ accent at 15% opacity; no prominent green border. */
const SELECTED_FILL = 'rgba(83,244,69,0.15)';

export function ChartOptionsSheet({
  visible,
  onClose,
  initialSection = 'top',
  selectedTimeframe,
  onSelectTimeframe,
  timeframeDisabled = false,
  chartType,
  onSelectChartType,
  indicatorsVisible,
  onToggleIndicatorsVisible,
  indicatorToolbarVisible,
  onShowIndicatorToolbar,
  onOpenAlerts,
  onOpenReplay,
  replayActive = false,
  onOpenStrategyInfo,
  onOpenChartSettings,
  onOpenIndicatorSettings,
}: ChartOptionsSheetProps) {
  const { width: windowWidth } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [infoType, setInfoType] = useState<ChartSeriesType | null>(null);
  const [gridWidth, setGridWidth] = useState(() =>
    Math.max(0, windowWidth - spacing[16] * 2),
  );
  const scrollViewRef = useRef<ElementRef<typeof ScrollView> | null>(null);
  const timeframeSectionYRef = useRef<number | null>(null);
  const pendingSectionRef = useRef<ChartOptionsSection>(initialSection);

  const applySectionScroll = useCallback(() => {
    const section = pendingSectionRef.current;
    if (
      shouldScrollChartOptionsToTimeframe(section) &&
      timeframeSectionYRef.current == null
    ) {
      return;
    }
    const y = resolveChartOptionsScrollY({
      section,
      timeframeSectionY: timeframeSectionYRef.current,
    });
    // Instant scroll before/during sheet enter so the user never sees a jump.
    requestAnimationFrame(() => {
      scrollViewRef.current?.scrollTo({ y, animated: false });
    });
  }, []);

  useEffect(() => {
    if (!visible) {
      return;
    }
    pendingSectionRef.current = initialSection;
    applySectionScroll();
  }, [applySectionScroll, initialSection, visible]);

  const onTimeframeSectionLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const nextY = event.nativeEvent.layout.y;
      timeframeSectionYRef.current = nextY;
      if (
        visible &&
        shouldScrollChartOptionsToTimeframe(pendingSectionRef.current)
      ) {
        applySectionScroll();
      }
    },
    [applySectionScroll, visible],
  );

  const indicatorMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return true;
    }
    return (
      CHART_OPTIONS_INDICATOR.label.toLowerCase().includes(q) ||
      CHART_OPTIONS_INDICATOR.disclosure.toLowerCase().includes(q) ||
      ['ma', 'sma', 'ma 20/44', 'sma 20/44', 'moving average'].some(
        (keyword) => keyword.includes(q),
      )
    );
  }, [query]);

  const infoCopy = SUPPORTED_CHART_SERIES.find((item) => item.id === infoType);

  const gridMetrics = useMemo(
    () => getTimeframeGridMetrics(gridWidth > 0 ? gridWidth : windowWidth - 32),
    [gridWidth, windowWidth],
  );

  const onGridLayout = (event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.width;
    if (next > 0 && Math.abs(next - gridWidth) > 0.5) {
      setGridWidth(next);
    }
  };

  return (
    <>
      <BottomSheet
        visible={visible}
        onClose={onClose}
        variant="chartOptions"
        title="Chart options"
        showHandle
        scrollable
        scrollViewRef={scrollViewRef}
        keyboardAware
        interactiveDismiss
        testID="chart-options-sheet"
      >
        <View style={styles.section}>
          <SectionHeading title="CHART TYPE" />
          <View style={styles.stack}>
            {SUPPORTED_CHART_SERIES.map((item) => {
              const selected = item.id === chartType;
              const Icon = CHART_TYPE_ICONS[item.id];
              const iconColor = selected
                ? colors.accentPrimary
                : colors.textPrimary;
              return (
                <View key={item.id} style={styles.optionRow}>
                  <Pressable
                    style={[styles.optionMain, selected && styles.optionSelected]}
                    onPress={() => onSelectChartType(item.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    accessibilityLabel={item.label}
                  >
                    <View style={styles.optionLeading}>
                      <Icon color={iconColor} size={iconSizes.sm} />
                      <Text
                        style={[
                          styles.optionLabel,
                          selected && styles.optionLabelSelected,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </View>
                    {selected ? (
                      <Check color={colors.accentPrimary} size={iconSizes.sm} />
                    ) : null}
                  </Pressable>
                  <Pressable
                    style={styles.infoButton}
                    onPress={() => setInfoType(item.id)}
                    accessibilityRole="button"
                    accessibilityLabel={`${item.label} information`}
                  >
                    <CircleHelp
                      color={colors.textInformation}
                      size={iconSizes.sm}
                    />
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeading title="INDICATORS" />
          <View style={styles.searchField}>
            <Search color={colors.textMuted} size={iconSizes.sm} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search indicators..."
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
              allowFontScaling
              accessibilityLabel="Search indicators"
              returnKeyType="search"
            />
          </View>
          {indicatorMatches ? (
            <Pressable
              style={[
                styles.fullOption,
                indicatorsVisible && styles.optionSelected,
              ]}
              onPress={onToggleIndicatorsVisible}
              accessibilityRole="button"
              accessibilityState={{ selected: indicatorsVisible }}
              accessibilityLabel={`${CHART_OPTIONS_INDICATOR.label} indicator`}
            >
              <View style={styles.indicatorTextBlock}>
                <Text
                  style={[
                    styles.optionLabelMedium,
                    indicatorsVisible && styles.optionLabelSelected,
                  ]}
                >
                  {CHART_OPTIONS_INDICATOR.label}
                </Text>
                <Text style={styles.optionHint}>
                  {CHART_OPTIONS_INDICATOR.disclosure}
                </Text>
              </View>
              {indicatorsVisible ? (
                <Check color={colors.accentPrimary} size={iconSizes.sm} />
              ) : null}
            </Pressable>
          ) : (
            <Text style={styles.emptySearch}>
              No indicators match “{query.trim()}”.
            </Text>
          )}
          <Pressable
            style={styles.linkRow}
            onPress={() => {
              onClose();
              onOpenStrategyInfo();
            }}
            accessibilityRole="button"
            accessibilityLabel="About"
          >
            <Text style={styles.linkText}>About</Text>
          </Pressable>
          {!indicatorToolbarVisible ? (
            <Pressable
              style={styles.linkRow}
              onPress={() => {
                onClose();
                onShowIndicatorToolbar();
              }}
              accessibilityRole="button"
              accessibilityLabel="Show indicator toolbar"
            >
              <Text style={styles.linkText}>Show indicator toolbar</Text>
            </Pressable>
          ) : null}
        </View>

        <View style={styles.section}>
          <SectionHeading title="SETTINGS" />
          <Pressable
            style={styles.fullOption}
            onPress={() => {
              onClose();
              onOpenChartSettings();
            }}
            accessibilityRole="button"
            accessibilityLabel="Open chart settings"
          >
            <Settings color={colors.textPrimary} size={iconSizes.sm} />
            <Text style={styles.optionLabelMedium}>Chart settings</Text>
          </Pressable>
          <Pressable
            style={styles.fullOption}
            onPress={() => {
              onClose();
              onOpenIndicatorSettings();
            }}
            accessibilityRole="button"
            accessibilityLabel="Open indicator settings"
          >
            <Settings color={colors.textPrimary} size={iconSizes.sm} />
            <Text style={styles.optionLabelMedium}>Indicator settings</Text>
          </Pressable>
        </View>

        <View
          style={styles.section}
          collapsable={false}
          onLayout={onTimeframeSectionLayout}
          testID="chart-options-timeframe-section"
        >
          <SectionHeading title="TIMEFRAME" />
          {timeframeDisabled ? (
            <Text style={styles.lockHint}>
              Timeframe is locked while Replay is active.
            </Text>
          ) : null}
          {CHART_OPTIONS_TIMEFRAME_GROUPS.map((group) => (
            <View key={group.label} style={styles.tfGroup}>
              <Text style={styles.tfGroupLabel}>{group.label}</Text>
              <View style={styles.tfGrid} onLayout={onGridLayout}>
                {group.options.map((tf) => {
                  const selected = tf === selectedTimeframe;
                  const disabled = timeframeDisabled;
                  return (
                    <Pressable
                      key={tf}
                      style={[
                        styles.tfTile,
                        { width: gridMetrics.tileWidth },
                        selected && styles.tfTileSelected,
                        disabled && styles.tfTileDisabled,
                      ]}
                      disabled={disabled}
                      onPress={() => {
                        if (tf === selectedTimeframe) {
                          return;
                        }
                        onSelectTimeframe(tf);
                        onClose();
                      }}
                      accessibilityRole="button"
                      accessibilityState={{ selected, disabled }}
                      accessibilityLabel={timeframeOptionLabel(tf)}
                    >
                      <Text
                        style={[
                          styles.tfTileText,
                          selected && styles.tfTileTextSelected,
                          disabled && styles.optionLabelDisabled,
                        ]}
                      >
                        {timeframeOptionLabel(tf)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <SectionHeading title="ALERTS" />
          <Pressable
            style={styles.fullOption}
            onPress={() => {
              onClose();
              onOpenAlerts();
            }}
            accessibilityRole="button"
            accessibilityLabel="Add alert"
          >
            <Bell color={colors.textPrimary} size={iconSizes.sm} />
            <Text style={styles.optionLabelMedium}>Add alert</Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <SectionHeading title="REPLAY" />
          <Pressable
            style={[styles.fullOption, replayActive && styles.optionDisabled]}
            disabled={replayActive}
            onPress={() => {
              onClose();
              onOpenReplay();
            }}
            accessibilityRole="button"
            accessibilityState={{ disabled: replayActive }}
            accessibilityLabel={
              replayActive ? 'Replay already active' : 'Replay from a bar'
            }
          >
            <History
              color={replayActive ? colors.textMuted : colors.textPrimary}
              size={iconSizes.sm}
            />
            <View style={styles.indicatorTextBlock}>
              <Text
                style={[
                  styles.optionLabelMedium,
                  replayActive && styles.optionLabelDisabled,
                ]}
              >
                {replayActive ? 'Replay in progress' : 'Replay from a bar'}
              </Text>
              {replayActive ? (
                <Text style={styles.optionHint}>
                  Exit Replay from the chart toolbar first.
                </Text>
              ) : null}
            </View>
          </Pressable>
        </View>

        <View style={styles.section}>
          <SectionHeading title="HELP" />
          <Pressable
            style={styles.fullOption}
            onPress={() => {
              onClose();
              onOpenStrategyInfo();
            }}
            accessibilityRole="button"
            accessibilityLabel="About"
          >
            <CircleHelp color={colors.textPrimary} size={iconSizes.sm} />
            <Text style={styles.optionLabelMedium}>About</Text>
          </Pressable>
          <Pressable
            style={styles.fullOption}
            onPress={() => {
              void Linking.openURL(GAINZALGO_HELP_URL).catch(() => undefined);
            }}
            accessibilityRole="link"
            accessibilityLabel="Open GainzAlgo charts website"
          >
            <Text style={styles.optionLabelMedium}>GainzAlgo website</Text>
          </Pressable>
        </View>
      </BottomSheet>

      <Modal
        transparent
        visible={infoType != null}
        animationType="fade"
        onRequestClose={() => setInfoType(null)}
        statusBarTranslucent
        navigationBarTranslucent
      >
        <Pressable style={styles.infoBackdrop} onPress={() => setInfoType(null)}>
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>{infoCopy?.label ?? 'Chart type'}</Text>
            <Text style={styles.infoBody}>{infoCopy?.description}</Text>
            <Pressable
              style={styles.infoClose}
              onPress={() => setInfoType(null)}
              accessibilityRole="button"
            >
              <Text style={styles.infoCloseText}>Close</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing[8],
  },
  stack: {
    gap: spacing[8],
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
  },
  optionMain: {
    flex: 1,
    minHeight: touchTargets.min,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[12],
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[8],
    borderRadius: 16,
    backgroundColor: 'rgba(16,16,20,0.92)',
    borderWidth: 1,
    borderColor: colors.controlBorder,
  },
  optionLeading: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[12],
  },
  fullOption: {
    minHeight: touchTargets.min,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[12],
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[8],
    borderRadius: 16,
    backgroundColor: 'rgba(16,16,20,0.92)',
    borderWidth: 1,
    borderColor: colors.controlBorder,
  },
  optionSelected: {
    backgroundColor: SELECTED_FILL,
    borderColor: colors.controlBorder,
  },
  optionDisabled: {
    opacity: 0.55,
  },
  optionLabel: {
    fontFamily: typography.option.fontFamily,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
    color: colors.textPrimary,
  },
  optionLabelMedium: {
    fontFamily: typography.option.fontFamily,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  optionLabelSelected: {
    color: colors.accentPrimary,
    fontWeight: '500',
  },
  optionLabelDisabled: {
    color: colors.textMuted,
  },
  optionHint: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 2,
  },
  infoButton: {
    width: 44,
    minHeight: touchTargets.min,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    backgroundColor: 'rgba(16,16,20,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchField: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
    paddingHorizontal: spacing[12],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.fieldBackground,
  },
  searchInput: {
    flex: 1,
    color: colors.textPrimary,
    fontFamily: typography.input.fontFamily,
    fontSize: 16,
    lineHeight: 22,
    paddingVertical: 10,
  },
  emptySearch: {
    ...typography.caption,
    color: colors.textMuted,
  },
  linkRow: {
    minHeight: 40,
    justifyContent: 'center',
  },
  linkText: {
    ...typography.caption,
    color: colors.accentPrimary,
    fontWeight: '600',
  },
  indicatorTextBlock: {
    flex: 1,
    minWidth: 0,
  },
  lockHint: {
    ...typography.caption,
    color: colors.textMuted,
  },
  tfGroup: {
    gap: spacing[8],
  },
  tfGroupLabel: {
    ...typography.smallControl,
    color: colors.textMuted,
    letterSpacing: 0.4,
  },
  tfGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    // Equal gap; tiles use fixed calculated widths so incomplete rows stay left-aligned.
    gap: TIMEFRAME_GRID_GAP,
  },
  tfTile: {
    // No flexGrow — prevents 1–3 item rows from stretching to full width.
    minHeight: TIMEFRAME_TILE_MIN_HEIGHT,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[4],
    backgroundColor: 'rgba(16,16,20,0.92)',
    borderWidth: 1,
    borderColor: colors.controlBorder,
  },
  tfTileSelected: {
    backgroundColor: SELECTED_FILL,
    borderColor: colors.controlBorder,
  },
  tfTileDisabled: {
    opacity: 0.45,
  },
  tfTileText: {
    fontFamily: typography.option.fontFamily,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  tfTileTextSelected: {
    color: colors.accentPrimary,
  },
  infoBackdrop: {
    flex: 1,
    backgroundColor: colors.overlayStrong,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  infoCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    backgroundColor: colors.popupBackground,
    padding: spacing.md,
    gap: spacing.sm,
  },
  infoTitle: {
    ...typography.title,
    color: colors.textPrimary,
  },
  infoBody: {
    ...typography.caption,
    color: colors.textMuted,
    lineHeight: 16,
  },
  infoClose: {
    alignSelf: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.xs,
    backgroundColor: colors.accentPrimary,
  },
  infoCloseText: {
    ...typography.label,
    color: colors.textOnAccent,
    fontWeight: '700',
  },
});
