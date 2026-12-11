import { StyleSheet, View } from 'react-native';

import { brandAssetStatus } from '../../constants/brandAssets';
import { BRAND_WATERMARK } from '../../constants/brandGeometry';
import { chartAppearance } from '../../constants/chartAppearance';
import { BrandWordmark } from '../brand/BrandWordmark';

/**
 * Official GainzAlgo watermark, chart-relative.
 * pointerEvents none so it never intercepts zoom/pan/crosshair.
 */
export function ChartWatermark({ opacity }: { opacity?: number }) {
  if (!brandAssetStatus.wordmark.renderInPhase02) {
    return null;
  }

  return (
    <View
      pointerEvents="none"
      style={[
        styles.root,
        {
          left: chartAppearance.watermark.left,
          bottom: chartAppearance.watermark.bottom,
          opacity: opacity ?? chartAppearance.watermark.opacity,
          // minHeight only — a fixed height clipped Inter descenders on Android.
          minHeight: BRAND_WATERMARK.outerHeight,
        },
      ]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <BrandWordmark scale={1} lockGeometry />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    zIndex: 2,
    overflow: 'visible',
  },
});
