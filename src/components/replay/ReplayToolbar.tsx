import { useState, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Eye, EyeOff, Scissors, X } from 'lucide-react-native';

import {
  colors,
  iconSizes,
  radii,
  touchTargets,
  typography,
} from '../../constants/theme';
import type { Timeframe } from '../../types/market';
import type {
  ReplayDataMode,
  ReplayIntervalId,
  ReplaySpeed,
  ReplayStatus,
} from '../../types/replay';
import { formatReplayIntervalChip } from '../../utils/replayToolbarPresentation';
import { ReplayIntervalSelector } from './ReplayIntervalSelector';
import { ReplaySpeedSelector } from './ReplaySpeedSelector';
import {
  ReplayJumpEndIcon,
  ReplayNextBarIcon,
  ReplayPauseIcon,
  ReplayPlayIcon,
  ReplayPrevBarIcon,
} from './ReplayToolbarIcons';

/**
 * Exact website Replay toolbar: one horizontal scroll row with group separators.
 * Order: Scissors | Play Prev Next Jump | Speed Interval | Progress | Hide Exit
 */
interface ReplayToolbarProps {
  status: ReplayStatus;
  timeframe: Timeframe;
  speed: ReplaySpeed;
  intervalId: ReplayIntervalId;
  dataMode: ReplayDataMode;
  progressCurrent: number;
  progressTotal: number;
  progressLoadedOnly?: boolean;
  toolbarVisible: boolean;
  canAdvance: boolean;
  canStepBack: boolean;
  onReselect: () => void;
  onTogglePlayPause: () => void;
  onStepBack: () => void;
  onStep: () => void;
  onJumpToRealtime: () => void;
  onChangeSpeed: (speed: ReplaySpeed) => void;
  onChangeInterval: (intervalId: ReplayIntervalId) => void;
  onToggleToolbar: () => void;
  onExit: () => void;
}

const ICON_COLOR = '#F3F4F6';
const ICON_MUTED = '#6B7280';

export function ReplayToolbar({
  status,
  timeframe,
  speed,
  intervalId,
  dataMode,
  progressCurrent,
  progressTotal,
  progressLoadedOnly = false,
  toolbarVisible,
  canAdvance,
  canStepBack,
  onReselect,
  onTogglePlayPause,
  onStepBack,
  onStep,
  onJumpToRealtime,
  onChangeSpeed,
  onChangeInterval,
  onToggleToolbar,
  onExit,
}: ReplayToolbarProps) {
  const insets = useSafeAreaInsets();
  const [speedOpen, setSpeedOpen] = useState(false);
  const [intervalOpen, setIntervalOpen] = useState(false);

  const playing = status === 'playing';
  const controlsDisabled = status === 'loading';
  const progressLabel = progressLoadedOnly
    ? `${progressCurrent} / ${progressTotal}*`
    : `${progressCurrent} / ${progressTotal}`;
  const intervalChip = formatReplayIntervalChip(intervalId, dataMode);
  const bottomSafe = Math.max(insets.bottom, 0);

  if (!toolbarVisible) {
    return (
      <View
        style={[styles.hiddenBar, { paddingBottom: Math.max(bottomSafe, 8) }]}
        accessibilityRole="summary"
        accessibilityLabel="Replay toolbar hidden"
      >
        <Pressable
          onPress={onToggleToolbar}
          style={styles.showButton}
          accessibilityRole="button"
          accessibilityLabel="Show Replay bar"
        >
          <Eye color={ICON_COLOR} size={iconSizes.md} strokeWidth={1.75} />
          <Text style={styles.showText}>Show Replay bar</Text>
        </Pressable>
        <Pressable
          onPress={onExit}
          style={styles.showButton}
          accessibilityRole="button"
          accessibilityLabel="Exit Replay"
        >
          <X color={ICON_MUTED} size={iconSizes.md} strokeWidth={1.75} />
          <Text style={styles.exitText}>Exit</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <>
      <View
        style={[styles.root, { paddingBottom: 8 + bottomSafe }]}
        accessibilityRole="summary"
        accessibilityLabel="Replay toolbar"
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          bounces={false}
          overScrollMode="never"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.row}
          // Keep toolbar swipes from fighting the chart WebView.
          nestedScrollEnabled
        >
          <IconButton
            label="Select another bar"
            onPress={onReselect}
            disabled={controlsDisabled}
          >
            <Scissors color={ICON_COLOR} size={20} strokeWidth={1.75} />
          </IconButton>

          <Separator />

          <IconButton
            label={playing ? 'Pause' : 'Play'}
            onPress={onTogglePlayPause}
            disabled={controlsDisabled}
          >
            {playing ? (
              <ReplayPauseIcon color={ICON_COLOR} />
            ) : (
              <ReplayPlayIcon color={ICON_COLOR} />
            )}
          </IconButton>
          <IconButton
            label="Step back one bar"
            onPress={onStepBack}
            disabled={controlsDisabled || !canStepBack}
            // Remain visible at the start boundary; only mute when disabled.
            alwaysVisible
          >
            <ReplayPrevBarIcon
              color={
                controlsDisabled || !canStepBack ? ICON_MUTED : ICON_COLOR
              }
            />
          </IconButton>
          <IconButton
            label="Step forward"
            onPress={onStep}
            disabled={controlsDisabled || !canAdvance}
          >
            <ReplayNextBarIcon
              color={controlsDisabled || !canAdvance ? ICON_MUTED : ICON_COLOR}
            />
          </IconButton>
          <IconButton
            label="Jump to end"
            onPress={onJumpToRealtime}
            disabled={controlsDisabled || !canAdvance}
          >
            <ReplayJumpEndIcon
              color={controlsDisabled || !canAdvance ? ICON_MUTED : ICON_COLOR}
            />
          </IconButton>

          <Separator />

          <Pressable
            onPress={() => setSpeedOpen(true)}
            disabled={controlsDisabled}
            style={[styles.textControl, controlsDisabled && styles.disabled]}
            accessibilityRole="button"
            accessibilityLabel={`Playback speed ${speed}x`}
          >
            <Text style={styles.textControlLabel}>{speed}x</Text>
          </Pressable>
          <Pressable
            onPress={() => setIntervalOpen(true)}
            disabled={controlsDisabled}
            style={[styles.textControl, controlsDisabled && styles.disabled]}
            accessibilityRole="button"
            accessibilityLabel={`Replay interval ${intervalChip}`}
          >
            <Text style={styles.textControlLabel}>{intervalChip}</Text>
          </Pressable>

          <Separator />

          <Text style={styles.progress} accessibilityLabel="Replay progress">
            {progressLabel}
          </Text>

          <Separator />

          <IconButton label="Hide Replay bar" onPress={onToggleToolbar}>
            <EyeOff color={ICON_COLOR} size={20} strokeWidth={1.75} />
          </IconButton>
          <IconButton label="Exit Replay" onPress={onExit}>
            <X color={ICON_COLOR} size={20} strokeWidth={1.75} />
          </IconButton>
        </ScrollView>
      </View>

      <ReplaySpeedSelector
        visible={speedOpen}
        selected={speed}
        onSelect={onChangeSpeed}
        onClose={() => setSpeedOpen(false)}
      />
      <ReplayIntervalSelector
        visible={intervalOpen}
        timeframe={timeframe}
        selected={intervalId}
        onSelect={onChangeInterval}
        onClose={() => setIntervalOpen(false)}
      />
    </>
  );
}

function Separator() {
  return (
    <View
      style={styles.separator}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

/** Layout already uses 48dp buttons — keep zero hitSlop to avoid neighbor overlap. */
const REPLAY_ICON_HIT_SLOP = { top: 0, bottom: 0, left: 0, right: 0 } as const;

function IconButton({
  label,
  onPress,
  children,
  disabled,
  alwaysVisible,
}: {
  label: string;
  onPress: () => void;
  children: ReactNode;
  disabled?: boolean;
  alwaysVisible?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      hitSlop={REPLAY_ICON_HIT_SLOP}
      style={[
        styles.iconButton,
        disabled && !alwaysVisible && styles.disabled,
        disabled && alwaysVisible && styles.disabledKeepVisible,
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
    minHeight: 61,
    paddingHorizontal: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.controlBorder,
    backgroundColor: 'rgba(5,5,8,0.9)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: touchTargets.min,
    paddingRight: 4,
  },
  iconButton: {
    width: touchTargets.min,
    height: touchTargets.min,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  textControl: {
    minWidth: 42,
    width: undefined,
    height: touchTargets.min,
    paddingHorizontal: 8,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  textControlLabel: {
    fontFamily: typography.option.fontFamily,
    fontSize: 11,
    fontWeight: '500',
    color: ICON_COLOR,
  },
  progress: {
    fontFamily: typography.option.fontFamily,
    fontSize: 11,
    fontWeight: '500',
    color: '#6B7280',
    fontVariant: ['tabular-nums'],
    paddingHorizontal: 8,
    textAlign: 'center',
  },
  separator: {
    width: StyleSheet.hairlineWidth,
    height: 24,
    marginHorizontal: 2,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignSelf: 'center',
  },
  disabled: {
    opacity: 0.35,
  },
  disabledKeepVisible: {
    opacity: 0.55,
  },
  hiddenBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.controlBorder,
    backgroundColor: 'rgba(5,5,8,0.9)',
  },
  showButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: touchTargets.min,
    paddingHorizontal: 14,
    borderRadius: radii.lg,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  showText: {
    fontFamily: typography.option.fontFamily,
    fontSize: 12,
    fontWeight: '600',
    color: ICON_COLOR,
  },
  exitText: {
    fontFamily: typography.option.fontFamily,
    fontSize: 12,
    fontWeight: '600',
    color: ICON_MUTED,
  },
});
