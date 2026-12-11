import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radii, touchTargets, typography } from '../../constants/theme';
import type { AlertChannels } from '../../types/alerts';

/** Email / Discord / Webhook toggles — 48dp hit height, compact label chrome. */

interface AlertChannelChipsProps {
  channels: AlertChannels;
  hasEmail: boolean;
  hasDiscord: boolean;
  hasWebhook: boolean;
  onChangeChannel: (channel: keyof AlertChannels, enabled: boolean) => void;
  /** Optional status line under chips (verified / configured / unconfigured). */
  statusHint?: string;
}

export function AlertChannelChips({
  channels,
  hasEmail,
  hasDiscord,
  hasWebhook,
  onChangeChannel,
  statusHint,
}: AlertChannelChipsProps) {
  return (
    <View style={styles.block}>
      <View style={styles.row}>
        <ChannelChip
          label="Email"
          enabled={channels.email}
          available={hasEmail}
          onToggle={(value) => onChangeChannel('email', value)}
        />
        <ChannelChip
          label="Discord"
          enabled={channels.discord}
          available={hasDiscord}
          onToggle={(value) => onChangeChannel('discord', value)}
        />
        <ChannelChip
          label="Webhook"
          enabled={channels.webhook}
          available={hasWebhook}
          onToggle={(value) => onChangeChannel('webhook', value)}
        />
      </View>
      {statusHint ? <Text style={styles.statusHint}>{statusHint}</Text> : null}
    </View>
  );
}

function ChannelChip({
  label,
  enabled,
  available,
  onToggle,
}: {
  label: string;
  enabled: boolean;
  available: boolean;
  onToggle: (value: boolean) => void;
}) {
  const active = enabled && available;
  return (
    <Pressable
      style={[
        styles.chip,
        active && styles.chipActive,
        !available && styles.chipDisabled,
      ]}
      disabled={!available}
      onPress={() => onToggle(!enabled)}
      accessibilityRole="switch"
      accessibilityState={{ checked: active, disabled: !available }}
      accessibilityLabel={
        available ? label : `${label} not configured`
      }
    >
      <Text style={[styles.chipText, active && styles.chipTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    minHeight: touchTargets.min,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radii.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.controlBorder,
    backgroundColor: '#050508',
    justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: colors.accentPrimary,
    borderColor: colors.accentPrimary,
  },
  chipDisabled: { opacity: 0.4 },
  chipText: {
    fontFamily: typography.option.fontFamily,
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  chipTextActive: {
    color: '#050508',
    fontWeight: '700',
  },
  statusHint: {
    fontFamily: typography.option.fontFamily,
    fontSize: 11,
    color: colors.textMuted,
    lineHeight: 14,
  },
});
