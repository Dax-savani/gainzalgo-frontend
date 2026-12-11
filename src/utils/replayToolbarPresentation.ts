import type { ReplayDataMode, ReplayIntervalId } from '../types/replay';
import { getReplayIntervalDefinition } from './replayEngine';

/**
 * Compact toolbar chip label.
 * Candle mode shows the interval id (e.g. 15m).
 * Aggregate-trade 1tick uses website-style "Tick"; other trade windows keep
 * their accurate labels (not claimed as raw exchange ticks).
 */
export function formatReplayIntervalChip(
  intervalId: ReplayIntervalId,
  dataMode: ReplayDataMode,
): string {
  if (dataMode === 'aggregate-trade') {
    if (intervalId === '1tick') {
      return 'Tick';
    }
    const definition = getReplayIntervalDefinition(intervalId);
    return definition.label;
  }
  return intervalId;
}

/** Documented left-to-right control ids for regression tests. */
export const REPLAY_TOOLBAR_CONTROL_ORDER = [
  'select',
  'separator',
  'playPause',
  'prev',
  'next',
  'jump',
  'separator',
  'speed',
  'interval',
  'separator',
  'progress',
  'separator',
  'hide',
  'exit',
] as const;

export const REPLAY_TOOLBAR_LAYOUT = {
  minHeight: 61,
  paddingHorizontal: 12,
  paddingVertical: 8,
  controlGap: 4,
  buttonSize: 44,
  buttonRadius: 12,
  textControlMinWidth: 42,
  textControlHeight: 44,
  background: 'rgba(5,5,8,0.9)',
  progressColor: '#6B7280',
  iconColor: '#F3F4F6',
} as const;
