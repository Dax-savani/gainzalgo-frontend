import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { colors, iconSizes, radii, touchTargets } from '../../constants/theme';

export interface IconButtonProps extends Omit<PressableProps, 'style'> {
  /** Visible icon node (keep geometry small; hit area stays ≥48). */
  icon: ReactNode;
  accessibilityLabel: string;
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
  size?: number;
}

export function IconButton({
  icon,
  accessibilityLabel,
  selected = false,
  disabled,
  style,
  size = touchTargets.min,
  ...rest
}: IconButtonProps) {
  return (
    <Pressable
      {...rest}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: Boolean(disabled), selected }}
      hitSlop={0}
      style={({ pressed }) => [
        styles.base,
        { width: size, height: size, borderRadius: radii.xs },
        selected && styles.selected,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <View style={styles.iconSlot}>{icon}</View>
    </Pressable>
  );
}

export const iconButtonDefaults = {
  iconSize: iconSizes.md,
  color: colors.textInformation,
  selectedColor: colors.accentPrimary,
} as const;

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: {
    backgroundColor: colors.accentGlow,
  },
  pressed: {
    opacity: 0.8,
  },
  disabled: {
    opacity: 0.4,
  },
});
