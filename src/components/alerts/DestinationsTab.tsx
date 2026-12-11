import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  colors,
  radii,
  spacing,
  touchTargets,
  typography,
} from '../../constants/theme';
import type {
  DestinationKind,
  DestinationRecord,
  EmailDestinationConfig,
} from '../../types/alerts';
import { getEmailDeliveryStatus } from '../../services/alerts/emailDelivery';
import { isEmailApiConfigured } from '../../services/alerts/emailApiClient';
import { CompactDropdown } from '../common/CompactDropdown';
import { SecretUrlInput } from './SecretUrlInput';

interface DestinationsTabProps {
  emailConfig: EmailDestinationConfig | null;
  emailAddress: string;
  destinations: DestinationRecord[];
  onChangeEmail: (value: string) => void;
  onBeginEmailEdit?: () => void;
  onRequestConfirmation: (email: string) => Promise<{ ok: boolean; message: string }>;
  onSendTestEmail: () => Promise<{ ok: boolean; message: string }>;
  onRemoveEmail: () => Promise<{ ok: boolean; message: string }>;
  onRefreshEmailStatus: () => Promise<void>;
  onAddDestination: (
    kind: DestinationKind,
    url: string,
  ) => Promise<{ ok: boolean; message: string }>;
  onRemoveDestination: (id: string) => void;
  onTestDestination: (id: string) => Promise<{ ok: boolean; message: string }>;
  /** Scroll the Alerts body so the focused field stays above the keyboard. */
  onRequestScrollIntoView?: (yOffset: number) => void;
  /** Changes when the Alerts sheet opens so URL visibility resets to masked. */
  visibilityResetToken?: string | number;
  /** Return to This chart / All alerts after configuring destinations. */
  onBackToAlertSettings?: () => void;
}

const KIND_OPTIONS: Array<{ value: DestinationKind; label: string }> = [
  { value: 'discord', label: 'Discord' },
  { value: 'webhook', label: 'Webhook' },
];

export function DestinationsTab({
  emailConfig,
  emailAddress,
  destinations,
  onChangeEmail,
  onBeginEmailEdit,
  onRequestConfirmation,
  onSendTestEmail,
  onRemoveEmail,
  onRefreshEmailStatus,
  onAddDestination,
  onRemoveDestination,
  onTestDestination,
  onRequestScrollIntoView,
  visibilityResetToken = 0,
  onBackToAlertSettings,
}: DestinationsTabProps) {
  const [kind, setKind] = useState<DestinationKind>('discord');
  const [url, setUrl] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [emailInput, setEmailInput] = useState(emailAddress);
  const [emailInputDirty, setEmailInputDirty] = useState(false);
  const [changeEmailMode, setChangeEmailMode] = useState(false);
  const emailInputRef = useRef(emailInput);
  emailInputRef.current = emailInput;
  const rootYRef = useRef(0);

  const scrollFieldIntoView = (localY: number) => {
    onRequestScrollIntoView?.(Math.max(0, rootYRef.current + localY - 24));
  };

  useEffect(() => {
    if (emailInputDirty || changeEmailMode) {
      return;
    }
    setEmailInput(emailAddress);
  }, [emailAddress, emailInputDirty, changeEmailMode]);

  useEffect(() => {
    if (
      emailConfig?.verified &&
      emailConfig.address &&
      emailInputRef.current.trim().toLowerCase() ===
        emailConfig.address.trim().toLowerCase()
    ) {
      setChangeEmailMode(false);
      setEmailInputDirty(false);
      setEmailInput(emailConfig.address);
    }
  }, [emailConfig?.address, emailConfig?.verified]);

  const showEmailEditor = !emailConfig?.verified || changeEmailMode;
  const emailStatus = getEmailDeliveryStatus(emailInput, {
    configured: Boolean(emailConfig?.address || emailInput.trim()),
    email: emailConfig?.address ?? null,
    verified: Boolean(emailConfig?.verified) && !changeEmailMode,
    verifiedAt: emailConfig?.verifiedAt ?? null,
    awaitingVerification:
      Boolean(emailConfig?.awaitingVerification) && !changeEmailMode,
    pendingExpiresAt: null,
    serviceAvailable: isEmailApiConfigured(),
  });

  const handleEmailChange = (value: string) => {
    setEmailInputDirty(true);
    setEmailInput(value);
    onBeginEmailEdit?.();
    onChangeEmail(value);
  };

  const emailStatusLabel = !showEmailEditor && emailConfig?.verified
    ? 'Verified'
    : emailConfig?.awaitingVerification && !changeEmailMode
      ? 'Awaiting verification'
      : emailStatus.phase === 'service_unavailable'
        ? 'Service unavailable'
        : 'Not configured';

  return (
    <View
      style={styles.root}
      onLayout={(event) => {
        rootYRef.current = event.nativeEvent.layout.y;
      }}
    >
      {onBackToAlertSettings ? (
        <Pressable
          style={styles.backHit}
          onPress={onBackToAlertSettings}
          accessibilityRole="button"
          accessibilityLabel="Back to alert settings"
        >
          <Text style={styles.backText}>Back</Text>
        </Pressable>
      ) : null}

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>Email</Text>
          <Text style={styles.statusChip}>{emailStatusLabel}</Text>
        </View>

        {emailStatus.phase === 'service_unavailable' ? (
          <Text style={styles.warn}>{emailStatus.message}</Text>
        ) : null}

        {!showEmailEditor ? (
          <>
            <Text style={styles.verifiedEmail}>{emailConfig?.address}</Text>
            <View style={styles.emailActions}>
              <Pressable
                style={styles.secondaryButton}
                disabled={busy}
                onPress={async () => {
                  setBusy(true);
                  const result = await onSendTestEmail();
                  setMessage(result.message);
                  setBusy(false);
                }}
                accessibilityRole="button"
                accessibilityLabel="Send test email"
              >
                <Text style={styles.secondaryText}>Send test</Text>
              </Pressable>
              <Pressable
                style={styles.linkHit}
                onPress={() => {
                  onBeginEmailEdit?.();
                  setChangeEmailMode(true);
                  setEmailInputDirty(true);
                  setEmailInput('');
                  onChangeEmail('');
                  setMessage('Enter a new address to re-verify.');
                }}
                accessibilityRole="button"
                accessibilityLabel="Edit email destination"
              >
                <Text style={styles.link}>Edit</Text>
              </Pressable>
              <Pressable
                style={styles.linkHit}
                onPress={async () => {
                  setBusy(true);
                  const result = await onRemoveEmail();
                  setChangeEmailMode(false);
                  setEmailInputDirty(false);
                  setEmailInput('');
                  setMessage(result.message);
                  setBusy(false);
                }}
                accessibilityRole="button"
                accessibilityLabel="Remove email destination"
              >
                <Text style={styles.remove}>Remove</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <TextInput
              style={styles.input}
              value={emailInput}
              onChangeText={handleEmailChange}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              placeholder="alert@example.com"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Configure email"
              editable={!busy}
              onFocus={() => scrollFieldIntoView(120)}
            />
            <Pressable
              style={[
                styles.confirmButton,
                (!emailStatus.confirmationAvailable || busy) &&
                  styles.buttonDisabled,
              ]}
              disabled={!emailStatus.confirmationAvailable || busy}
              onPress={async () => {
                setBusy(true);
                const result = await onRequestConfirmation(emailInput);
                setMessage(result.message);
                if (result.ok) {
                  setEmailInputDirty(false);
                }
                setBusy(false);
              }}
              accessibilityRole="button"
              accessibilityLabel="Configure email — send confirmation link"
            >
              {busy ? (
                <ActivityIndicator color={colors.accentPrimary} />
              ) : (
                <Text style={styles.confirmText}>Configure</Text>
              )}
            </Pressable>
            <Pressable
              style={styles.linkHit}
              onPress={() => void onRefreshEmailStatus()}
              accessibilityRole="button"
              accessibilityLabel="Check verification status"
            >
              <Text style={styles.link}>Check status</Text>
            </Pressable>
          </>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Discord / Webhook</Text>
        <Text style={styles.status}>
          Discord{' '}
          {destinations.some((d) => d.kind === 'discord') ? '✓' : '—'}
          {'   '}
          Webhook{' '}
          {destinations.some((d) => d.kind === 'webhook') ? '✓' : '—'}
        </Text>

        <Text style={styles.meta}>Type</Text>
        <CompactDropdown
          value={kind}
          options={KIND_OPTIONS}
          onChange={(next) => {
            setKind(next);
          }}
          accessibilityLabel="Destination type"
        />

        <Text style={styles.meta}>URL</Text>
        <SecretUrlInput
          value={url}
          onChangeText={setUrl}
          resetToken={`${visibilityResetToken}:${kind}`}
          placeholder={
            kind === 'discord'
              ? 'https://discord.com/api/webhooks/…'
              : 'https://example.com/hooks/…'
          }
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={
            kind === 'discord' ? 'Discord webhook URL' : 'Webhook URL'
          }
          editable={!busy}
          onFocus={() => scrollFieldIntoView(360)}
        />
        <Pressable
          style={[
            styles.confirmButton,
            !url.trim() && styles.buttonDisabled,
          ]}
          disabled={!url.trim() || busy}
          onPress={async () => {
            setBusy(true);
            const result = await onAddDestination(kind, url);
            setMessage(result.message);
            if (result.ok) {
              setUrl('');
            }
            setBusy(false);
          }}
          accessibilityRole="button"
          accessibilityLabel={
            kind === 'discord'
              ? 'Configure Discord destination'
              : 'Configure Webhook destination'
          }
        >
          <Text style={styles.confirmText}>
            {kind === 'discord' ? 'Configure Discord' : 'Configure Webhook'}
          </Text>
        </Pressable>

        {destinations.map((dest) => (
          <View key={dest.id} style={styles.destCard}>
            <View style={styles.destHeader}>
              <Text style={styles.destTitle}>
                {dest.kind === 'discord' ? 'Discord' : 'Webhook'}
              </Text>
              <Text style={styles.statusChip}>Configured</Text>
            </View>
            <Text style={styles.destLabel}>{dest.label}</Text>
            <View style={styles.destActions}>
              <Pressable
                style={styles.linkHit}
                onPress={async () => {
                  setBusy(true);
                  const result = await onTestDestination(dest.id);
                  setMessage(result.message);
                  setBusy(false);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Send test to ${dest.kind}`}
              >
                <Text style={styles.link}>Send test</Text>
              </Pressable>
              <Pressable
                style={styles.linkHit}
                onPress={() => onRemoveDestination(dest.id)}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${dest.kind}`}
              >
                <Text style={styles.remove}>Remove</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </View>

      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  backHit: {
    minHeight: touchTargets.min,
    justifyContent: 'center',
  },
  backText: {
    ...typography.option,
    color: colors.accentPrimary,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  card: {
    borderWidth: 1,
    borderColor: 'rgba(83,244,69,0.22)',
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: 8,
    backgroundColor: '#101210',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    ...typography.option,
    color: colors.textPrimary,
    fontWeight: '700',
  },
  statusChip: {
    ...typography.micro,
    color: colors.accentPrimary,
    fontWeight: '700',
  },
  meta: {
    fontFamily: typography.option.fontFamily,
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
  },
  input: {
    minHeight: touchTargets.min,
    borderWidth: 1,
    borderColor: '#60616B',
    borderRadius: 8,
    paddingHorizontal: 12,
    color: colors.textPrimary,
    backgroundColor: '#050508',
    fontFamily: typography.option.fontFamily,
    fontSize: 16,
    fontWeight: '500',
  },
  confirmButton: {
    minHeight: touchTargets.min,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(83,244,69,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(83,244,69,0.35)',
  },
  buttonDisabled: { opacity: 0.4 },
  confirmText: {
    fontFamily: typography.option.fontFamily,
    fontSize: 13,
    fontWeight: '700',
    color: colors.accentPrimary,
  },
  secondaryButton: {
    minHeight: touchTargets.min,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.controlBorder,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  secondaryText: {
    ...typography.option,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  status: {
    ...typography.micro,
    color: colors.textMuted,
  },
  verifiedEmail: {
    ...typography.option,
    color: colors.textPrimary,
    fontWeight: '600',
  },
  emailActions: {
    gap: 2,
  },
  destCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.controlBorder,
    borderRadius: radii.md,
    padding: spacing.sm,
    gap: 4,
    backgroundColor: '#050508',
  },
  destHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  destTitle: {
    ...typography.option,
    color: colors.textPrimary,
    fontWeight: '700',
    fontSize: 12,
  },
  destLabel: {
    ...typography.micro,
    color: colors.textMuted,
  },
  destActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  linkHit: {
    minHeight: touchTargets.min,
    justifyContent: 'center',
    paddingVertical: 4,
  },
  link: {
    ...typography.caption,
    color: colors.accentPrimary,
    fontWeight: '600',
  },
  remove: {
    ...typography.caption,
    color: colors.candleBearish,
    fontWeight: '600',
  },
  message: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  warn: {
    ...typography.caption,
    color: colors.candleBearish,
    lineHeight: 16,
  },
});
