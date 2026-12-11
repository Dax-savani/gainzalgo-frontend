import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TIMEFRAME_LABELS } from '../../constants/market';
import {
  colors,
  radii,
  spacing,
  touchTargets,
  typography,
} from '../../constants/theme';
import type { AlertRule } from '../../types/alerts';
import type { ChartTimeframe } from '../../types/chart';
import { DEMO_STRATEGY_LABEL, type AlertSignalFilter } from '../../types/signals';
import {
  ALERT_RULE_TIMEFRAMES,
  ALERT_TIMEFRAME_HINT,
  channelDestinationStatusHint,
  thisChartContextLabel,
} from '../../utils/alertPresentation';
import { signalFilterLabel } from '../../utils/alertValidation';
import { CompactDropdown } from '../common/CompactDropdown';
import { SegmentedControl } from '../common/SegmentedControl';
import { AlertChannelChips } from './AlertChannelChips';

interface ThisChartTabProps {
  rule: AlertRule | null;
  hasEmail: boolean;
  hasDiscord: boolean;
  hasWebhook: boolean;
  emailAwaiting?: boolean;
  onChangeTimeframe: (timeframe: ChartTimeframe) => void;
  onChangeSide: (side: AlertSignalFilter) => void;
  onChangeChannel: (channel: keyof AlertRule['channels'], enabled: boolean) => void;
  onOpenDestinations: () => void;
  onOpenAllAlerts: () => void;
}

const SIDE_OPTIONS: Array<{ value: AlertSignalFilter; label: string }> = [
  { value: 'both', label: signalFilterLabel('both') },
  { value: 'buy', label: signalFilterLabel('buy') },
  { value: 'sell', label: signalFilterLabel('sell') },
];

const TF_OPTIONS = ALERT_RULE_TIMEFRAMES.map((tf) => ({
  value: tf,
  label: TIMEFRAME_LABELS[tf],
}));

export function ThisChartTab({
  rule,
  hasEmail,
  hasDiscord,
  hasWebhook,
  emailAwaiting = false,
  onChangeTimeframe,
  onChangeSide,
  onChangeChannel,
  onOpenDestinations,
  onOpenAllAlerts,
}: ThisChartTabProps) {
  if (!rule) {
    return (
      <View style={styles.root}>
        <Text style={styles.empty}>No alert · BTC/USDT · {DEMO_STRATEGY_LABEL}</Text>
        <Pressable
          onPress={onOpenAllAlerts}
          style={styles.manage}
          accessibilityRole="button"
          accessibilityLabel="Create alert in All alerts"
        >
          <Text style={styles.manageText}>Create alert</Text>
        </Pressable>
      </View>
    );
  }

  const hasAnyDestination = hasEmail || hasDiscord || hasWebhook;
  const statusHint = channelDestinationStatusHint({
    hasEmail,
    hasDiscord,
    hasWebhook,
    emailAwaiting,
  });

  return (
    <View style={styles.root}>
      <Text style={styles.meta}>{thisChartContextLabel(rule)}</Text>
      <Text style={styles.hint}>{ALERT_TIMEFRAME_HINT}</Text>

      <Text style={styles.label}>Timeframe</Text>
      <CompactDropdown
        value={rule.timeframe}
        options={[...TF_OPTIONS]}
        onChange={onChangeTimeframe}
        accessibilityLabel="Alert timeframe"
      />

      <Text style={styles.label}>Signal</Text>
      <SegmentedControl
        value={rule.side}
        options={SIDE_OPTIONS}
        onChange={onChangeSide}
        accessibilityLabel="Signal direction"
      />

      <Text style={styles.label}>Send to</Text>
      {!hasAnyDestination ? (
        <Pressable
          onPress={onOpenDestinations}
          style={styles.setupHit}
          accessibilityRole="button"
          accessibilityLabel="Manage destinations"
        >
          <Text style={styles.setupLink}>Manage destinations</Text>
        </Pressable>
      ) : (
        <>
          <AlertChannelChips
            channels={rule.channels}
            hasEmail={hasEmail}
            hasDiscord={hasDiscord}
            hasWebhook={hasWebhook}
            onChangeChannel={onChangeChannel}
            statusHint={statusHint}
          />
          <Pressable
            onPress={onOpenDestinations}
            style={styles.setupHit}
            accessibilityRole="button"
            accessibilityLabel="Manage destinations"
          >
            <Text style={styles.setupLink}>Manage destinations</Text>
          </Pressable>
        </>
      )}

      <Pressable
        onPress={onOpenAllAlerts}
        style={styles.manage}
        accessibilityRole="button"
        accessibilityLabel="Open All alerts"
      >
        <Text style={styles.manageText}>All alerts</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.sm },
  empty: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
  meta: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  label: {
    fontFamily: typography.option.fontFamily,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
    color: colors.textMuted,
    marginTop: 2,
  },
  hint: {
    ...typography.micro,
    color: colors.textMuted,
    lineHeight: 14,
  },
  setupHit: {
    minHeight: touchTargets.min,
    justifyContent: 'center',
  },
  setupLink: {
    ...typography.option,
    color: colors.accentPrimary,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  manage: {
    marginTop: spacing.xs,
    minHeight: touchTargets.min,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
  },
  manageText: {
    ...typography.option,
    color: colors.textSecondary,
    textDecorationLine: 'underline',
    fontWeight: '600',
  },
});
