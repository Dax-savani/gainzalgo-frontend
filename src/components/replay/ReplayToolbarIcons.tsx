import Svg, { Line, Path, Rect } from 'react-native-svg';

/** Thin outlined icons matching GainzAlgo website Replay controls. */
const STROKE = 1.6;

interface IconProps {
  color: string;
  size?: number;
}

export function ReplayPlayIcon({ color, size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M8.5 6.8v10.4L18 12 8.5 6.8z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

export function ReplayPauseIcon({ color, size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect
        x="7"
        y="6.5"
        width="3.2"
        height="11"
        rx="0.6"
        stroke={color}
        strokeWidth={STROKE}
        fill="none"
      />
      <Rect
        x="13.8"
        y="6.5"
        width="3.2"
        height="11"
        rx="0.6"
        stroke={color}
        strokeWidth={STROKE}
        fill="none"
      />
    </Svg>
  );
}

/** Previous bar: left triangle with leading vertical boundary. */
export function ReplayPrevBarIcon({ color, size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Line
        x1="6.5"
        y1="6.5"
        x2="6.5"
        y2="17.5"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
      />
      <Path
        d="M17.5 6.8v10.4L8.2 12l9.3-5.2z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

/** Next bar: right triangle with trailing vertical boundary. */
export function ReplayNextBarIcon({ color, size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6.5 6.8v10.4L15.8 12 6.5 6.8z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        fill="none"
      />
      <Line
        x1="17.5"
        y1="6.5"
        x2="17.5"
        y2="17.5"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** Jump to end: double chevron-style triangles into an end boundary. */
export function ReplayJumpEndIcon({ color, size = 22 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4.2 7.2v9.6L11.2 12 4.2 7.2z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        fill="none"
      />
      <Path
        d="M11 7.2v9.6L18 12 11 7.2z"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinejoin="round"
        fill="none"
      />
      <Line
        x1="19.2"
        y1="6.5"
        x2="19.2"
        y2="17.5"
        stroke={color}
        strokeWidth={STROKE}
        strokeLinecap="round"
      />
    </Svg>
  );
}
