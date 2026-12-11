import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Scissors, X } from 'lucide-react-native';

import {
  colors,
  iconSizes,
  radii,
  spacing,
  touchTargets,
  typography,
} from '../../constants/theme';

interface ReplaySelectionBannerProps {
  error?: string | null;
  onCancel: () => void;
}

export function ReplaySelectionBanner({
  error,
  onCancel,
}: ReplaySelectionBannerProps) {
  return (
    <View style={styles.root} accessibilityRole="summary">
      <View style={styles.row}>
        <Scissors
          color={colors.accentPrimary}
          size={iconSizes.md}
          strokeWidth={2.2}
        />
        <View style={styles.textWrap}>
          <Text style={styles.instruction}>
            Tap a candle to start replay from there
          </Text>
          <Text style={styles.hint}>
            Pan and pinch still work. Cancel anytime.
          </Text>
        </View>
        <Pressable
          onPress={onCancel}
          style={styles.cancelButton}
          accessibilityRole="button"
          accessibilityLabel="Cancel replay selection"
        >
          <X color={colors.textSecondary} size={iconSizes.md} strokeWidth={2.2} />
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    marginHorizontal: spacing[8],
    marginBottom: spacing[4],
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[8],
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: 'rgba(83,244,69,0.35)',
    backgroundColor: 'rgba(5,5,8,0.94)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  instruction: {
    fontFamily: typography.option.fontFamily,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  hint: {
    fontFamily: typography.option.fontFamily,
    fontSize: 11,
    color: colors.textMuted,
  },
  cancelButton: {
    minWidth: touchTargets.min,
    minHeight: touchTargets.min,
    paddingHorizontal: 8,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  cancelText: {
    fontFamily: typography.option.fontFamily,
    fontSize: 10,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  error: {
    fontFamily: typography.option.fontFamily,
    fontSize: 11,
    color: colors.candleBearish,
    marginTop: 6,
  },
});
