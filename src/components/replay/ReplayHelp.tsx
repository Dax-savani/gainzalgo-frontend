import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radii, spacing, typography } from '../../constants/theme';

interface ReplayHelpProps {
  visible: boolean;
  onClose: () => void;
}

const HELP_ITEMS = [
  'Enter Replay from Chart options → Replay from a bar, then tap a closed candle.',
  'Candle Replay advances completed historical candles only through the Replay horizon.',
  'Aggregate-trade Replay builds candles from real Binance aggTrades (not raw ticks).',
  'Play / Pause starts or freezes playback without resetting position.',
  'Step back / Step forward move one supported interval and stay paused.',
  'Jump to end advances to the latest available historical Replay bar (not live Exit).',
  'Speed changes wall-clock cadence only; supported values are app-defined (not website-invented).',
  'Interval selects candle Replay or aggregate-trade Replay modes that this app actually supports.',
  'Select another bar pauses and lets you pick a new start without exiting Replay.',
  'Hide keeps the session running; Show restores the toolbar; Exit restores the live chart.',
];

export function ReplayHelp({ visible, onClose }: ReplayHelpProps) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <View style={styles.card}>
          <Text style={styles.title}>Replay help</Text>
          <Text style={styles.subtitle}>Touch controls for mobile Replay</Text>
          {HELP_ITEMS.map((item) => (
            <Text key={item} style={styles.item}>
              • {item}
            </Text>
          ))}
          <Pressable
            onPress={onClose}
            style={styles.closeButton}
            accessibilityRole="button"
            accessibilityLabel="Close replay help"
          >
            <Text style={styles.closeText}>Close</Text>
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.backgroundSecondary,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  title: {
    ...typography.title,
    color: colors.textPrimary,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  item: {
    ...typography.caption,
    color: colors.textPrimary,
    lineHeight: 18,
  },
  closeButton: {
    marginTop: spacing.md,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.accentGreen,
  },
  closeText: {
    ...typography.label,
    color: colors.accentGreen,
  },
});
