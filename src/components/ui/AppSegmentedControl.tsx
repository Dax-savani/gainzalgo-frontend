import { Pressable, StyleSheet, View } from 'react-native';

import {
  colors,
  controlHeights,
  radii,
  shadows,
  spacing,
  typography,
} from '../../constants/theme';
import { AppText } from './AppText';

export interface AppSegmentOption<T extends string> {
  value: T;
  label: string;
}

export interface AppSegmentedControlProps<T extends string> {
  value: T;
  options: Array<AppSegmentOption<T>>;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
  /** Website alerts segmented height is 32; hit area padded to remain usable. */
  size?: 'compact' | 'standard';
}

/**
 * Verified alerts-style segmented control.
 * Visible height ~32 with selected accent #53F445 and black label.
 */
export function AppSegmentedControl<T extends string>({
  value,
  options,
  onChange,
  accessibilityLabel,
  size = 'compact',
}: AppSegmentedControlProps<T>) {
  return (
    <View
      style={styles.root}
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            style={[
              styles.item,
              size === 'standard' && styles.itemStandard,
              selected && styles.itemSelected,
            ]}
          >
            <AppText
              variant="segmented"
              color={selected ? colors.textOnAccent : colors.textMuted}
              style={selected ? styles.labelSelected : undefined}
            >
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    gap: spacing[2],
    padding: spacing[2],
    borderRadius: radii.xl,
    backgroundColor: colors.surface1,
    borderWidth: 1,
    borderColor: colors.controlBorder,
  },
  item: {
    flex: 1,
    minHeight: controlHeights.segmented,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    paddingHorizontal: spacing[8],
  },
  itemStandard: {
    minHeight: controlHeights.standard,
  },
  itemSelected: {
    backgroundColor: colors.accentPrimary,
    ...shadows.segmentedSelected,
  },
  labelSelected: {
    ...typography.segmented,
    color: colors.textOnAccent,
  },
});
