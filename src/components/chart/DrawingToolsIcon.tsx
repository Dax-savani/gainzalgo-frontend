import Svg, { Path } from 'react-native-svg';

import { colors } from '../../constants/theme';

interface DrawingToolsIconProps {
  size?: number;
  color?: string;
}

/**
 * Compact wavy drawing-line glyph matching the website drawing-tools control
 * (not a rising chart / bar icon).
 */
export function DrawingToolsIcon({
  size = 18,
  color = colors.textPrimary,
}: DrawingToolsIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M3.5 15.5c2.2-4.5 3.6-4.5 5.8 0s3.6 4.5 5.8 0 3.6-4.5 5.4 0"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
