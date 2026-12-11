import {
  Text,
  type StyleProp,
  type TextProps,
  type TextStyle,
} from 'react-native';

import { colors, typography } from '../../constants/theme';

export type AppTextVariant = keyof typeof typography;

export interface AppTextProps extends TextProps {
  variant?: AppTextVariant;
  color?: string;
  style?: StyleProp<TextStyle>;
}

export function AppText({
  variant = 'body',
  color = colors.textPrimary,
  style,
  children,
  allowFontScaling = true,
  ...rest
}: AppTextProps) {
  return (
    <Text
      {...rest}
      allowFontScaling={allowFontScaling}
      style={[typography[variant], { color }, style]}
    >
      {children}
    </Text>
  );
}
