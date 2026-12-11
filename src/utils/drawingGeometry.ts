import {
  FIB_EXTENSION_RATIOS,
  FIB_RETRACEMENT_RATIOS,
  FREEHAND_MAX_POINTS,
} from '../constants/drawingToolsCatalog';
import type { ChartPoint } from '../types/drawings';

export function isValidPoint(
  time: number | null | undefined,
  price: number | null | undefined,
): time is number {
  return (
    typeof time === 'number' &&
    typeof price === 'number' &&
    Number.isFinite(time) &&
    Number.isFinite(price)
  );
}

export function pointsEqual(a: ChartPoint, b: ChartPoint): boolean {
  return a.time === b.time && a.price === b.price;
}

/**
 * Retracement convention (documented default):
 * A = first swing anchor, B = second swing anchor.
 * Level = B - ratio × (B − A)
 * so ratio 0 = swing end (B), ratio 1 = swing start (A).
 * Not claimed to match GainzAlgo website internals.
 */
export function fibRetracementLevels(
  startPrice: number,
  endPrice: number,
): Array<{ ratio: number; price: number }> {
  const delta = endPrice - startPrice;
  return FIB_RETRACEMENT_RATIOS.map((ratio) => ({
    ratio,
    price: endPrice - delta * ratio,
  }));
}

/**
 * Extension: measure A→B, project from C.
 * level = cPrice + (bPrice - aPrice) * ratio
 */
export function fibExtensionLevels(
  aPrice: number,
  bPrice: number,
  cPrice: number,
): Array<{ ratio: number; price: number }> {
  const move = bPrice - aPrice;
  return FIB_EXTENSION_RATIOS.map((ratio) => ({
    ratio,
    price: cPrice + move * ratio,
  }));
}

/** Compact fib overlay label: ratio + price. */
export function formatFibLevelLabel(
  ratio: number,
  price: number,
  priceDigits = 2,
): string {
  const ratioText =
    ratio === 0 || ratio === 1 || ratio === 0.5
      ? String(ratio)
      : ratio.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
  const abs = Math.abs(price);
  const digits =
    abs >= 1000 ? Math.min(2, priceDigits) : abs >= 1 ? priceDigits : 4;
  return `${ratioText} · ${price.toFixed(digits)}`;
}

/**
 * Risk:Reward display as 1:N where N = reward/risk.
 * Example: risk 10, reward 20 → "Risk:Reward 1:2.00"
 */
export function formatRiskRewardLabel(
  entry: number,
  target: number,
  stop: number,
): string | null {
  const ratio = riskRewardRatio(entry, target, stop);
  if (ratio == null) {
    return null;
  }
  return `Risk:Reward 1:${ratio.toFixed(2)}`;
}

export function validateLongPosition(
  entry: number,
  target: number,
  stop: number,
): string | null {
  if (![entry, target, stop].every(Number.isFinite)) {
    return 'Invalid prices.';
  }
  if (!(target > entry)) {
    return 'Long target must be above entry.';
  }
  if (!(stop < entry)) {
    return 'Long stop must be below entry.';
  }
  return null;
}

export function validateShortPosition(
  entry: number,
  target: number,
  stop: number,
): string | null {
  if (![entry, target, stop].every(Number.isFinite)) {
    return 'Invalid prices.';
  }
  if (!(target < entry)) {
    return 'Short target must be below entry.';
  }
  if (!(stop > entry)) {
    return 'Short stop must be above entry.';
  }
  return null;
}

export function riskRewardRatio(
  entry: number,
  target: number,
  stop: number,
): number | null {
  const reward = Math.abs(target - entry);
  const risk = Math.abs(entry - stop);
  if (!Number.isFinite(reward) || !Number.isFinite(risk) || risk === 0) {
    return null;
  }
  return reward / risk;
}

export function priceDifference(
  startPrice: number,
  endPrice: number,
): { absolute: number; percent: number | null } {
  const absolute = endPrice - startPrice;
  if (!Number.isFinite(startPrice) || startPrice === 0) {
    return { absolute, percent: null };
  }
  return { absolute, percent: (absolute / startPrice) * 100 };
}

export function elapsedSeconds(startTime: number, endTime: number): number {
  return Math.abs(endTime - startTime);
}

export function formatElapsed(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) {
    return `${s}s`;
  }
  const m = Math.floor(s / 60);
  if (m < 60) {
    return `${m}m ${s % 60}s`;
  }
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

export function downsampleFreehandPoints(
  points: ChartPoint[],
  maxPoints: number = FREEHAND_MAX_POINTS,
): ChartPoint[] {
  if (points.length <= maxPoints) {
    return points;
  }
  const result: ChartPoint[] = [];
  const step = (points.length - 1) / (maxPoints - 1);
  for (let i = 0; i < maxPoints; i += 1) {
    result.push(points[Math.round(i * step)]);
  }
  return result;
}

export function validateAnnotationText(
  text: string,
  maxLength = 120,
): string | null {
  const trimmed = text.trim();
  if (!trimmed) {
    return 'Text cannot be empty.';
  }
  if (trimmed.length > maxLength) {
    return `Text must be ${maxLength} characters or fewer.`;
  }
  return null;
}

/** Screen-space distance between two points. */
export function distance2d(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  return Math.sqrt(dx * dx + dy * dy);
}
