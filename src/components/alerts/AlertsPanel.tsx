import { useCallback, useEffect, useRef, useState, type ElementRef } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  colors,
  radii,
  spacing,
  touchTargets,
  typography,
} from '../../constants/theme';
import { useAlertsStore } from '../../store/useAlertsStore';
import type { useAlerts } from '../../hooks/useAlerts';
import { DEMO_STRATEGY_LABEL } from '../../types/signals';
import {
  alertRuleCountLabel,
  alertsSheetTitle,
  validateAlertDraftForSave,
} from '../../utils/alertPresentation';
import { focusedFieldScrollY } from '../../utils/sheetKeyboardLayout';
import { BottomSheet } from '../ui/BottomSheet';
import { AlertsTabs } from './AlertsTabs';
import { AllAlertsTab } from './AllAlertsTab';
import { DestinationsTab } from './DestinationsTab';
import { DiscardChangesDialog } from './DiscardChangesDialog';
import { ThisChartTab } from './ThisChartTab';

type AlertsApi = ReturnType<typeof useAlerts>;

export function AlertsPanel({ alerts }: { alerts: AlertsApi }) {
  const title = alertsSheetTitle(DEMO_STRATEGY_LABEL, 'BTC/USDT');
  const scrollRef = useRef<ElementRef<typeof ScrollView> | null>(null);
  const [visibilityResetToken, setVisibilityResetToken] = useState(0);

  useEffect(() => {
    if (alerts.panelOpen) {
      setVisibilityResetToken((token) => token + 1);
    }
  }, [alerts.panelOpen]);

  const handleSave = async () => {
    const validation = validateAlertDraftForSave({
      draft: alerts.draft,
      hasEmail: alerts.hasEmail,
      hasDiscord: alerts.hasDiscord,
      hasWebhook: alerts.hasWebhook,
    });
    if (!validation.ok) {
      useAlertsStore.setState({ error: validation.message });
      alerts.showNotice(validation.message, 'info');
      return;
    }
    useAlertsStore.setState({ error: null });
    await alerts.saveDraft();
  };

  const scrollFieldIntoView = useCallback((yOffset: number) => {
    const targetY = focusedFieldScrollY({ fieldY: yOffset });
    const run = () => {
      scrollRef.current?.scrollTo({
        y: targetY,
        animated: true,
      });
    };
    requestAnimationFrame(run);
    if (Platform.OS === 'android') {
      setTimeout(run, 80);
    }
  }, []);

  return (
    <>
      <BottomSheet
        visible={alerts.panelOpen}
        onClose={alerts.requestClosePanel}
        variant="alerts"
        title={title}
        showHandle
        showClose
        scrollable={false}
        interactiveDismiss
        contentPullToDismiss={false}
        canDismiss={() => !alerts.dirty}
        // Shared BottomSheet keyboard viewport (overlap-only; no KAV).
        keyboardAware
        dismissAccessibilityLabel="Close alerts"
        contentStyle={styles.sheetBody}
      >
        <View style={styles.pinned}>
          <AlertsTabs active={alerts.activeTab} onChange={alerts.setActiveTab} />
          {alerts.dirty ? (
            <Text style={styles.unsaved} accessibilityLiveRegion="polite">
              You have unsaved changes.
            </Text>
          ) : null}
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          // Avoid dismissing the keyboard when the sheet resizes around focus.
          keyboardDismissMode="none"
          nestedScrollEnabled
          bounces
          showsVerticalScrollIndicator={false}
        >
          {alerts.activeTab === 'this-chart' ? (
            <ThisChartTab
              rule={alerts.draftRule}
              hasEmail={alerts.hasEmail}
              hasDiscord={alerts.hasDiscord}
              hasWebhook={alerts.hasWebhook}
              emailAwaiting={Boolean(alerts.draft.email?.awaitingVerification)}
              onChangeTimeframe={alerts.setDraftTimeframe}
              onChangeSide={alerts.setDraftSide}
              onChangeChannel={alerts.setDraftChannel}
              onOpenDestinations={() => alerts.setActiveTab('destinations')}
              onOpenAllAlerts={() => alerts.setActiveTab('all-alerts')}
            />
          ) : null}

          {alerts.activeTab === 'all-alerts' ? (
            <AllAlertsTab
              rule={alerts.draftRule}
              hasEmail={alerts.hasEmail}
              hasDiscord={alerts.hasDiscord}
              hasWebhook={alerts.hasWebhook}
              emailAwaiting={Boolean(alerts.draft.email?.awaitingVerification)}
              onEnsureRule={() =>
                alerts.ensureDraftRule(alerts.draftRule?.timeframe ?? '15m')
              }
              onRemoveRule={alerts.removeDraftRule}
              onChangeTimeframe={alerts.setDraftTimeframe}
              onChangeSide={alerts.setDraftSide}
              onChangeChannel={alerts.setDraftChannel}
              onOpenDestinations={() => alerts.setActiveTab('destinations')}
            />
          ) : null}

          {alerts.activeTab === 'destinations' ? (
            <DestinationsTab
              emailConfig={alerts.draft.email}
              emailAddress={alerts.draft.email?.address ?? ''}
              destinations={alerts.draft.destinations}
              onChangeEmail={alerts.setDraftEmail}
              onBeginEmailEdit={alerts.beginEmailEdit}
              onRequestConfirmation={alerts.requestConfirmation}
              onSendTestEmail={alerts.sendTestEmail}
              onRemoveEmail={alerts.removeEmailDestination}
              onRefreshEmailStatus={async () => {
                await alerts.syncEmailStatus();
              }}
              onAddDestination={alerts.addDestinationValidated}
              onRemoveDestination={(id) => {
                void alerts.removeDestination(id);
              }}
              onTestDestination={alerts.sendTestDestination}
              onRequestScrollIntoView={scrollFieldIntoView}
              visibilityResetToken={visibilityResetToken}
              onBackToAlertSettings={() => alerts.setActiveTab('this-chart')}
            />
          ) : null}

          {alerts.error ? (
            <Text style={styles.error}>{alerts.error}</Text>
          ) : null}
        </ScrollView>

        <View style={[styles.footer, styles.pinned]}>
          <Text style={styles.count}>
            {alertRuleCountLabel(alerts.draft.rules.length)}
          </Text>
          <View style={styles.actions}>
            {alerts.dirty ? (
              <Pressable
                onPress={alerts.openDiscard}
                accessibilityRole="button"
                accessibilityLabel="Discard unsaved alert changes"
                style={styles.discardHit}
              >
                <Text style={styles.discardText}>Discard</Text>
              </Pressable>
            ) : null}
            <Pressable
              style={[
                styles.save,
                (!alerts.dirty || alerts.saving) && styles.saveDisabled,
              ]}
              onPress={() => {
                void handleSave();
              }}
              disabled={!alerts.dirty || alerts.saving}
              accessibilityRole="button"
              accessibilityLabel="Save alert"
              accessibilityState={{
                disabled: !alerts.dirty || alerts.saving,
              }}
            >
              <Text style={styles.saveText}>
                {alerts.saving ? 'Saving…' : 'Save'}
              </Text>
            </Pressable>
          </View>
        </View>
      </BottomSheet>

      <DiscardChangesDialog
        visible={alerts.discardOpen}
        onDiscard={alerts.discardDraft}
        onKeepEditing={alerts.keepEditing}
      />
      <DiscardChangesDialog
        visible={alerts.closeConfirmOpen}
        title="Close with unsaved changes?"
        onDiscard={() => {
          alerts.discardDraft();
          alerts.forceClosePanel();
        }}
        onKeepEditing={alerts.keepEditing}
      />
    </>
  );
}

const styles = StyleSheet.create({
  sheetBody: {
    flexGrow: 1,
    flexShrink: 1,
    minHeight: 0,
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  pinned: {
    flexGrow: 0,
    flexShrink: 0,
  },
  scroll: {
    flexGrow: 1,
    flexShrink: 1,
    minHeight: 0,
  },
  scrollContent: {
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  unsaved: {
    ...typography.caption,
    color: colors.accentPrimary,
    fontWeight: '600',
  },
  error: {
    ...typography.caption,
    color: colors.candleBearish,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.controlBorder,
  },
  count: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  discardHit: {
    minHeight: touchTargets.min,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  discardText: {
    ...typography.option,
    color: colors.textSecondary,
    textDecorationLine: 'underline',
  },
  save: {
    minHeight: touchTargets.min,
    paddingHorizontal: 18,
    borderRadius: radii.md,
    backgroundColor: colors.accentPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveDisabled: {
    opacity: 0.4,
  },
  saveText: {
    ...typography.option,
    color: colors.textOnAccent,
    fontWeight: '700',
  },
});
