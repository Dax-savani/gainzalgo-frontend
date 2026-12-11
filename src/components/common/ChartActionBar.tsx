import { Bell } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  colors,
  iconSizes,
  spacing,
  touchTargets,
  typography,
} from '../../constants/theme';

interface ChartActionBarProps {
  onAlertsPress?: () => void;
  alertsActive?: boolean;
  /** @deprecated Replay entry is Chart options only (Phase 05). */
  onReplayPress?: () => void;
  replayDisabled?: boolean;
  replayActive?: boolean;
}

/**
 * Live-mode bottom strip: Alerts entry only.
 * Replay is entered via Chart options → "Replay from a bar".
 */
export function ChartActionBar({
  onAlertsPress,
  alertsActive = false,
}: ChartActionBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        { paddingBottom: Math.max(insets.bottom, spacing[4]) },
      ]}
      accessibilityRole="summary"
      accessibilityLabel="Alerts"
    >
      <Pressable
        style={styles.item}
        onPress={onAlertsPress}
        disabled={!onAlertsPress}
        accessibilityRole="button"
        accessibilityLabel={alertsActive ? 'Alerts open' : 'Open alerts'}
        accessibilityState={{ disabled: !onAlertsPress }}
      >
        <Bell
          color={alertsActive ? colors.accentPrimary : colors.textMuted}
          size={iconSizes.md}
          strokeWidth={2}
        />
        <Text style={[styles.title, alertsActive && styles.titleActive]}>
          Alerts
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    borderTopColor: colors.controlBorder,
    backgroundColor: colors.baseBackground,
    paddingHorizontal: spacing[12],
    paddingTop: 0,
  },
  item: {
    minHeight: touchTargets.min,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[8],
  },
  title: {
    ...typography.option,
    color: colors.textMuted,
    fontWeight: '600',
  },
  titleActive: {
    color: colors.accentPrimary,
  },
});
