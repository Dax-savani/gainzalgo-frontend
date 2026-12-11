import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { BRAND_WATERMARK } from '../../constants/brandGeometry';
import { colors, typography } from '../../constants/theme';
import { BrandMark } from './BrandMark';

export interface BrandWordmarkProps {
  /** Scale relative to verified 22px watermark (1 = website size). */
  scale?: number;
  color?: string;
  markColor?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  /**
   * When true, locks the decorative watermark to verified CSS-pixel geometry
   * (avoids accessibility font scaling changing brand proportions).
   */
  lockGeometry?: boolean;
}

/**
 * Scalable GainzAlgo mark + wordmark.
 * Screen placement is owned by ChartWatermark / callers.
 */
export function BrandWordmark({
  scale = 1,
  color = colors.textWhite,
  markColor,
  style,
  accessibilityLabel = 'GainzAlgo',
  lockGeometry = false,
}: BrandWordmarkProps) {
  const symbolWidth = BRAND_WATERMARK.symbolWidth * scale;
  const symbolHeight = BRAND_WATERMARK.symbolHeight * scale;
  const gap = BRAND_WATERMARK.symbolMarginRight * scale;
  const fontSize = BRAND_WATERMARK.wordmarkFontSize * scale;
  const lineHeight = BRAND_WATERMARK.wordmarkLineHeight * scale;
  const letterSpacing = BRAND_WATERMARK.wordmarkLetterSpacing * scale;

  return (
    <View
      style={[styles.row, { minHeight: BRAND_WATERMARK.outerHeight * scale }, style]}
      accessibilityRole="header"
      accessibilityLabel={accessibilityLabel}
    >
      <BrandMark
        width={symbolWidth}
        height={symbolHeight}
        color={markColor}
        accessibilityLabel=""
      />
      <Text
        style={[
          styles.wordmark,
          {
            color,
            fontSize,
            lineHeight,
            letterSpacing,
            marginLeft: gap,
          },
        ]}
        allowFontScaling={!lockGeometry}
      >
        GainzAlgo
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wordmark: {
    ...typography.brandWordmark,
    color: colors.textWhite,
  },
});
