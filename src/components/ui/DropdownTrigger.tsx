import { ChevronDown } from 'lucide-react-native';
import {
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import {
  colors,
  controlHeights,
  iconSizes,
  radii,
  spacing,
  touchTargets,
} from '../../constants/theme';
import { AppText } from './AppText';

export interface DropdownTriggerProps extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  accessibilityLabel: string;
  open?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Standard chart-options style trigger (44h / 14px / radius 16). */
export function DropdownTrigger({
  label,
  accessibilityLabel,
  open = false,
  disabled,
  style,
  ...rest
}: DropdownTriggerProps) {
  return (
    <Pressable
      {...rest}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: Boolean(disabled), expanded: open }}
      hitSlop={{
        top: Math.max(0, (touchTargets.min - controlHeights.standard) / 2),
        bottom: Math.max(0, (touchTargets.min - controlHeights.standard) / 2),
        left: 0,
        right: 0,
      }}
      style={({ pressed }) => [
        styles.trigger,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <AppText variant="option" color={colors.textPrimary} numberOfLines={1} style={styles.label}>
        {label}
      </AppText>
      <ChevronDown
        color={colors.textInformation}
        size={iconSizes.sm}
        strokeWidth={2}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  trigger: {
    minHeight: controlHeights.standard,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[8],
    paddingHorizontal: spacing[14],
    borderRadius: radii.xl,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.controlBorder,
  },
  label: {
    flex: 1,
  },
  pressed: {
    opacity: 0.88,
  },
  disabled: {
    opacity: 0.45,
  },
});
