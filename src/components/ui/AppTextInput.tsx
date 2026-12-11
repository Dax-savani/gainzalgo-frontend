import {
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import {
  colors,
  controlHeights,
  fontFamilies,
  radii,
  spacing,
  typography,
} from '../../constants/theme';
import { AppText } from './AppText';

export interface AppTextInputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerStyle?: StyleProp<ViewStyle>;
}

export function AppTextInput({
  label,
  error,
  containerStyle,
  editable = true,
  style,
  ...rest
}: AppTextInputProps) {
  const hasError = Boolean(error);

  return (
    <View style={containerStyle}>
      {label ? (
        <AppText variant="smallControl" color={colors.textMuted} style={styles.label}>
          {label}
        </AppText>
      ) : null}
      <TextInput
        {...rest}
        editable={editable}
        placeholderTextColor={colors.textMuted}
        allowFontScaling
        style={[
          styles.input,
          hasError && styles.inputError,
          !editable && styles.inputDisabled,
          style,
        ]}
      />
      {hasError ? (
        <AppText variant="caption" color={colors.signalSell} style={styles.error}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    marginBottom: spacing[6],
  },
  input: {
    minHeight: controlHeights.standard,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.fieldBackground,
    paddingHorizontal: spacing[12],
    color: colors.textPrimary,
    fontFamily: fontFamilies.interRegular,
    fontSize: typography.input.fontSize,
    lineHeight: typography.input.lineHeight,
  },
  inputError: {
    borderColor: colors.signalSell,
  },
  inputDisabled: {
    opacity: 0.5,
  },
  error: {
    marginTop: spacing[4],
  },
});
