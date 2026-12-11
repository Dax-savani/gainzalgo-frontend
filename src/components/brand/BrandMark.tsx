import Svg, { Rect } from 'react-native-svg';

import {
  BRAND_BARS,
  BRAND_VIEWBOX_ATTR,
  BRAND_WATERMARK,
} from '../../constants/brandGeometry';
import { brandColors } from '../../constants/theme';

export interface BrandMarkProps {
  /** Rendered width; height follows verified aspect ratio. */
  width?: number;
  height?: number;
  color?: string;
  accessibilityLabel?: string;
}

/**
 * Official three-bar GainzAlgo symbol from verified SVG geometry.
 * Does not invent zigzag / arrow / candlestick alternatives.
 */
export function BrandMark({
  width = BRAND_WATERMARK.symbolWidth,
  height = BRAND_WATERMARK.symbolHeight,
  color = brandColors.logoGreen,
  accessibilityLabel = 'GainzAlgo',
}: BrandMarkProps) {
  return (
    <Svg
      width={width}
      height={height}
      viewBox={BRAND_VIEWBOX_ATTR}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      {BRAND_BARS.map((bar, index) => (
        <Rect
          key={`bar-${index}`}
          x={bar.x}
          y={bar.y}
          width={bar.width}
          height={bar.height}
          rx={bar.rx}
          fill={color}
        />
      ))}
    </Svg>
  );
}
