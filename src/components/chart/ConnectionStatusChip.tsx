import { StyleSheet, Text, View } from 'react-native';

import { colors, typography } from '../../constants/theme';
import type { MarketUiStatus } from '../../types/chart';
import type { ReplayDataMode } from '../../types/replay';

interface ConnectionStatusChipProps {
  status: MarketUiStatus;
  replayMode?: ReplayDataMode | null;
  inspecting?: boolean;
}

function statusLabel(status: MarketUiStatus): string {
  switch (status) {
    case 'loading':
      return 'LOADING';
    case 'connecting':
      return 'CONNECTING';
    case 'live':
      return 'LIVE';
    case 'stale':
      return 'STALE';
    case 'replay':
      return 'REPLAY';
    case 'reconnecting':
      return 'RECONNECTING';
    case 'disconnected':
      return 'DISCONNECTED';
    case 'unavailable':
      return 'UNAVAILABLE';
    default:
      return 'DISCONNECTED';
  }
}

function statusColor(status: MarketUiStatus): string {
  if (status === 'live' || status === 'replay') {
    return colors.accentPrimary;
  }
  if (
    status === 'unavailable' ||
    status === 'disconnected' ||
    status === 'stale'
  ) {
    return colors.candleBearish;
  }
  return colors.textMuted;
}

export function ConnectionStatusChip({
  status,
  replayMode = null,
  inspecting = false,
}: ConnectionStatusChipProps) {
  const modeLabel =
    status === 'replay'
      ? replayMode === 'aggregate-trade'
        ? 'TRADES'
        : replayMode === 'candle'
          ? 'CANDLES'
          : null
      : null;

  return (
    <View
      style={styles.chip}
      accessibilityRole="text"
      accessibilityLabel={`Connection ${statusLabel(status)}`}
    >
      <View style={[styles.dot, { backgroundColor: statusColor(status) }]} />
      <Text style={[styles.text, { color: statusColor(status) }]}>
        {statusLabel(status)}
      </Text>
      {modeLabel ? (
        <Text style={styles.mode}>
          {modeLabel}
          {inspecting ? ' · inspect' : ''}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 99,
  },
  text: {
    fontFamily: typography.compact.fontFamily,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '400',
    letterSpacing: 0.4,
  },
  mode: {
    ...typography.micro,
    color: colors.textMuted,
    fontWeight: '400',
  },
});
