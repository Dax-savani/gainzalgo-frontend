import { useState } from 'react';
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
  alertRulePresence,
  alertRulePresenceLabel,
  channelDestinationStatusHint,
  thisChartContextLabel,
} from '../../utils/alertPresentation';
import { signalFilterLabel } from '../../utils/alertValidation';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { CompactDropdown } from '../common/CompactDropdown';
import { SegmentedControl } from '../common/SegmentedControl';
import { AlertChannelChips } from './AlertChannelChips';

interface AllAlertsTabProps {
  rule: AlertRule | null;
  hasEmail: boolean;
  hasDiscord: boolean;
  hasWebhook: boolean;
  emailAwaiting?: boolean;
  onEnsureRule: () => void;
  onRemoveRule: () => void;
  onChangeTimeframe: (timeframe: ChartTimeframe) => void;
  onChangeSide: (side: AlertSignalFilter) => void;
  onChangeChannel: (channel: keyof AlertRule['channels'], enabled: boolean) => void;
  onOpenDestinations?: () => void;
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

export function AllAlertsTab({
  rule,
  hasEmail,
  hasDiscord,
  hasWebhook,
  emailAwaiting = false,
  onEnsureRule,
  onRemoveRule,
  onChangeTimeframe,
  onChangeSide,
  onChangeChannel,
  onOpenDestinations,
}: AllAlertsTabProps) {
  const [confirmRemove, setConfirmRemove] = useState(false);
  const presence = alertRulePresence(rule);
  const statusHint = channelDestinationStatusHint({
    hasEmail,
    hasDiscord,
    hasWebhook,
    emailAwaiting,
  });

  return (
    <View style={styles.root}>
      <Text style={styles.hint}>{ALERT_TIMEFRAME_HINT}</Text>

      {rule ? (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.symbolText}>
              <Text style={styles.symbol}>{thisChartContextLabel(rule)}</Text>
              <Text style={styles.presenceBadge}>
                {alertRulePresenceLabel(presence)}
              </Text>
            </View>
            <Pressable
              onPress={() => setConfirmRemove(true)}
              accessibilityRole="button"
              accessibilityLabel="Remove alert"
              style={styles.removeHit}
            >
              <Text style={styles.remove}>Remove</Text>
            </Pressable>
          </View>

          <Text style={styles.meta}>Timeframe</Text>
          <CompactDropdown
            value={rule.timeframe}
            options={[...TF_OPTIONS]}
            onChange={onChangeTimeframe}
            accessibilityLabel="Alert timeframe"
          />

          <Text style={styles.meta}>Signal</Text>
          <SegmentedControl
            value={rule.side}
            options={SIDE_OPTIONS}
            onChange={onChangeSide}
            accessibilityLabel="Signal direction"
          />

          <Text style={styles.meta}>Send to</Text>
          <AlertChannelChips
            channels={rule.channels}
            hasEmail={hasEmail}
            hasDiscord={hasDiscord}
            hasWebhook={hasWebhook}
            onChangeChannel={onChangeChannel}
            statusHint={statusHint}
          />
          {onOpenDestinations ? (
            <Pressable
              onPress={onOpenDestinations}
              style={styles.destLink}
              accessibilityRole="button"
              accessibilityLabel="Manage destinations"
            >
              <Text style={styles.destLinkText}>Manage destinations</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <View style={styles.emptyBlock}>
          <Text style={styles.emptyTitle}>No saved alert</Text>
          <Text style={styles.hint}>
            One BTC/USDT · {DEMO_STRATEGY_LABEL} rule only.
          </Text>
          <Pressable
            style={styles.addButton}
            onPress={onEnsureRule}
            accessibilityRole="button"
            accessibilityLabel="Create alert"
          >
            <Text style={styles.addText}>Create alert</Text>
          </Pressable>
        </View>
      )}

      <ConfirmDialog
        visible={confirmRemove}
        title="Remove alert?"
        description="Removes the BTC/USDT rule from this draft. Destinations are kept. Save to apply."
        confirmLabel="Remove"
        cancelLabel="Cancel"
        variant="destructive"
        onConfirm={() => {
          setConfirmRemove(false);
          onRemoveRule();
        }}
        onCancel={() => setConfirmRemove(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.sm },
  hint: {
    ...typography.micro,
    color: colors.textMuted,
    lineHeight: 14,
  },
  card: {
    borderWidth: 1,
    borderColor: 'rgba(83,244,69,0.18)',
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: 10,
    backgroundColor: '#101210',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  symbolText: { flex: 1, minWidth: 0, gap: 2 },
  symbol: {
    ...typography.option,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  presenceBadge: {
    ...typography.micro,
    color: colors.accentPrimary,
    fontWeight: '600',
  },
  removeHit: {
    minHeight: touchTargets.min,
    minWidth: touchTargets.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  remove: {
    ...typography.caption,
    color: colors.candleBearish,
    fontWeight: '600',
  },
  meta: {
    fontFamily: typography.option.fontFamily,
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  destLink: {
    minHeight: touchTargets.min,
    justifyContent: 'center',
  },
  destLinkText: {
    ...typography.option,
    color: colors.accentPrimary,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  emptyBlock: {
    gap: spacing.sm,
  },
  emptyTitle: {
    ...typography.option,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  addButton: {
    minHeight: touchTargets.min,
    borderWidth: 1,
    borderColor: 'rgba(83,244,69,0.35)',
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#101210',
  },
  addText: {
    ...typography.option,
    color: colors.accentPrimary,
    fontWeight: '700',
  },
});
