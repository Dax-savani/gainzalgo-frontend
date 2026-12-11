import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, spacing } from '../../constants/theme';
import { AppText } from './AppText';

export interface SectionHeadingProps {
  title: string;
  description?: string;
  style?: StyleProp<ViewStyle>;
}

export function SectionHeading({ title, description, style }: SectionHeadingProps) {
  return (
    <View style={[styles.root, style]}>
      <AppText variant="smallControl" color={colors.textMuted} style={styles.title}>
        {title}
      </AppText>
      {description ? (
        <AppText variant="caption" color={colors.textInformation}>
          {description}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: spacing[4],
  },
  title: {
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
});
