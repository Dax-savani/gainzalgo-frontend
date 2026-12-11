import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, spacing } from '../../constants/theme';

export interface DividerProps {
  style?: StyleProp<ViewStyle>;
  inset?: boolean;
}

export function Divider({ style, inset = false }: DividerProps) {
  return (
    <View
      style={[
        styles.line,
        inset && { marginHorizontal: spacing[16] },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  line: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.controlBorder,
    alignSelf: 'stretch',
  },
});
