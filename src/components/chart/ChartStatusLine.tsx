import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TIMEFRAME_LABELS } from '../../constants/market';
import { colors, spacing, touchTargets, typography } from '../../constants/theme';
import type { CandleStats, MarketUiStatus } from '../../types/chart';
import type { StatusLinePreferences } from '../../types/chartPreferences';
import type { Timeframe } from '../../types/market';
import type { ReplayDataMode } from '../../types/replay';
import {
  formatOhlcPrice,
  formatOhlcSignedChange,
  formatSignedPercent,
} from '../../utils/candleStats';
import { ConnectionStatusChip } from './ConnectionStatusChip';

interface ChartStatusLineProps {
  timeframe: Timeframe;
  stats: CandleStats | null;
  uiStatus: MarketUiStatus;
  replayMode?: ReplayDataMode | null;
  inspecting?: boolean;
  visibility?: Partial<StatusLinePreferences>;
  /** Optional Replay lock hint shown under the OHLC block. */
  lockedHint?: string | null;
  /** Reports laid-out height so chart overlays can clear the status block. */
  onHeightChange?: (height: number) => void;
  /**
   * Opens Chart options at the TIMEFRAME section.
   * Invisible press target — same text styles; hitSlop expands touch only.
   */
  onPressTimeframe?: () => void;
}

/**
 * Multiline website-style OHLC block overlaid on the chart texture.
 *
 * 15m · LIVE
 * O …  H …  L …
 * C …  -389.58 (-0.81%)
 */
export function ChartStatusLine({
  timeframe,
  stats,
  uiStatus,
  replayMode = null,
  inspecting = false,
  visibility,
  lockedHint = null,
  onHeightChange,
  onPressTimeframe,
}: ChartStatusLineProps) {
  const changeColor = resolveChangeColor(stats?.change ?? 0);
  const showTimeframe = visibility?.showTimeframe ?? true;
  const showOhlc = visibility?.showOhlc ?? true;
  const showBarChange = visibility?.showBarChange ?? true;
  const showVolume = visibility?.showVolume ?? false;
  const timeframeLabel = TIMEFRAME_LABELS[timeframe];
  // Expand hit area without changing layout gap next to LIVE / OHLC.
  const timeframeHitSlop = Math.max(
    0,
    Math.ceil((touchTargets.min - 18) / 2),
  );

  return (
    <View
      style={styles.root}
      accessibilityRole="summary"
      accessibilityLabel={buildAccessibilityLabel(
        timeframe,
        stats,
        uiStatus,
        { showTimeframe, showOhlc, showBarChange, showVolume },
      )}
      onLayout={(event) => {
        onHeightChange?.(event.nativeEvent.layout.height);
      }}
    >
      <View style={styles.statusRow}>
        {showTimeframe ? (
          onPressTimeframe ? (
            <Pressable
              onPress={onPressTimeframe}
              hitSlop={timeframeHitSlop}
              accessibilityRole="button"
              accessibilityLabel={`Timeframe ${timeframeLabel}. Open timeframe options`}
              accessibilityHint="Opens chart options at the timeframe section"
              testID="chart-status-timeframe"
            >
              <Text style={styles.timeframe} allowFontScaling>
                {timeframeLabel}
              </Text>
            </Pressable>
          ) : (
            <Text style={styles.timeframe} allowFontScaling>
              {timeframeLabel}
            </Text>
          )
        ) : null}
        <ConnectionStatusChip
          status={uiStatus}
          replayMode={replayMode}
          inspecting={inspecting}
        />
      </View>

      {stats && showOhlc ? (
        <>
          <View style={styles.ohlcRow}>
            <OhlcItem label="O" value={formatOhlcPrice(stats.open)} />
            <OhlcItem label="H" value={formatOhlcPrice(stats.high)} />
            <OhlcItem label="L" value={formatOhlcPrice(stats.low)} />
          </View>
          <View style={styles.closeRow}>
            <OhlcItem label="C" value={formatOhlcPrice(stats.close)} />
            {showBarChange ? (
              <Text
                style={[styles.change, { color: changeColor }]}
                allowFontScaling
              >
                {formatOhlcSignedChange(stats.change)} (
                {formatSignedPercent(stats.changePercent)})
              </Text>
            ) : null}
          </View>
        </>
      ) : !stats && showOhlc ? (
        <Text style={styles.placeholder} allowFontScaling>
          {uiStatus === 'loading' || uiStatus === 'connecting'
            ? 'Loading…'
            : 'No candle data'}
        </Text>
      ) : null}
      {stats && showVolume ? (
        <Text style={styles.volume} allowFontScaling>
          <Text style={styles.ohlcLabel}>Vol </Text>
          {formatVolume(stats.volume)}
        </Text>
      ) : null}
      {lockedHint ? (
        <Text style={styles.lockedHint} allowFontScaling>
          {lockedHint}
        </Text>
      ) : null}
    </View>
  );
}

function OhlcItem({ label, value }: { label: string; value: string }) {
  return (
    <Text style={styles.ohlcItem} allowFontScaling>
      <Text style={styles.ohlcLabel}>{label} </Text>
      <Text style={styles.ohlcValue}>{value}</Text>
    </Text>
  );
}

function resolveChangeColor(change: number): string {
  if (change > 0) {
    return colors.candleBullish;
  }
  if (change < 0) {
    return colors.candleBearish;
  }
  return colors.textPrimary;
}

function buildAccessibilityLabel(
  timeframe: Timeframe,
  stats: CandleStats | null,
  uiStatus: MarketUiStatus,
  visibility: StatusLinePreferences,
): string {
  const parts: string[] = [];
  if (visibility.showTimeframe) {
    parts.push(`Timeframe ${TIMEFRAME_LABELS[timeframe]}`);
  }
  parts.push(uiStatus);
  if (!stats) {
    return parts.join(', ');
  }
  if (visibility.showOhlc) {
    parts.push(
      `Open ${formatOhlcPrice(stats.open)}`,
      `High ${formatOhlcPrice(stats.high)}`,
      `Low ${formatOhlcPrice(stats.low)}`,
      `Close ${formatOhlcPrice(stats.close)}`,
    );
    if (visibility.showBarChange) {
      parts.push(
        `Change ${formatOhlcSignedChange(stats.change)} ${formatSignedPercent(stats.changePercent)}`,
      );
    }
  }
  if (visibility.showVolume) {
    parts.push(`Volume ${formatVolume(stats.volume)}`);
  }
  return parts.join(', ');
}

function formatVolume(volume: number): string {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: volume >= 100 ? 0 : 2,
  }).format(volume);
}

const styles = StyleSheet.create({
  root: {
    paddingHorizontal: spacing[8],
    paddingTop: spacing[4],
    paddingBottom: spacing[6],
    gap: 2,
    // Transparent so the chart texture continues behind OHLC (website-style).
    backgroundColor: 'transparent',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing[8],
  },
  timeframe: {
    fontFamily: typography.body.fontFamily,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '400',
    color: colors.textPrimary,
  },
  ohlcRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: spacing[12],
    rowGap: 2,
  },
  closeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: spacing[12],
    rowGap: 2,
  },
  ohlcItem: {
    fontFamily: typography.body.fontFamily,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '400',
  },
  ohlcLabel: {
    color: colors.textMuted,
  },
  ohlcValue: {
    color: colors.textPrimary,
  },
  change: {
    fontFamily: typography.body.fontFamily,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '400',
  },
  volume: {
    fontFamily: typography.body.fontFamily,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '400',
    color: colors.textPrimary,
  },
  placeholder: {
    fontFamily: typography.body.fontFamily,
    fontSize: 12,
    lineHeight: 18,
    color: colors.textMuted,
  },
  lockedHint: {
    fontFamily: typography.micro.fontFamily,
    fontSize: 10,
    lineHeight: 14,
    color: colors.textMuted,
  },
});
