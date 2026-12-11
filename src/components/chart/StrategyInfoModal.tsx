import Constants from 'expo-constants';
import { Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { BrandMark } from '../brand';
import { colors, radii, spacing, touchTargets, typography } from '../../constants/theme';
import { DEMO_STRATEGY_DISCLOSURE, DEMO_STRATEGY_LABEL } from '../../types/signals';

interface StrategyInfoModalProps {
  visible: boolean;
  onClose: () => void;
}

function resolveAppVersion(): string {
  const fromExpo = Constants.expoConfig?.version?.trim();
  if (fromExpo) {
    return fromExpo;
  }
  const fromManifest = (
    Constants as { nativeAppVersion?: string | null }
  ).nativeAppVersion?.trim();
  if (fromManifest) {
    return fromManifest;
  }
  return 'unknown';
}

export function StrategyInfoModal({ visible, onClose }: StrategyInfoModalProps) {
  const appVersion = resolveAppVersion();

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <View
          style={styles.card}
          // Prevent backdrop press from closing when tapping the card.
          onStartShouldSetResponder={() => true}
        >
          <View style={styles.brandRow}>
            <BrandMark width={28} height={29} accessibilityLabel="GainzAlgo logo" />
            <View style={styles.brandText}>
              <Text style={styles.title}>GainzAlgo</Text>
              <Text
                style={styles.version}
                accessibilityLabel={`Application version ${appVersion}`}
              >
                Version {appVersion}
              </Text>
            </View>
          </View>

          <Text style={styles.meta}>Market data · Binance Spot</Text>
          <Text style={styles.meta}>Indicator · {DEMO_STRATEGY_LABEL}</Text>

          <Text style={styles.disclosure}>{DEMO_STRATEGY_DISCLOSURE}</Text>

          <Text style={styles.attribution}>
            Charts use TradingView Lightweight Charts™ (Apache-2.0).
          </Text>
          <Pressable
            onPress={() => {
              void Linking.openURL('https://www.tradingview.com/');
            }}
            accessibilityRole="link"
            accessibilityLabel="TradingView website"
            style={styles.linkHit}
          >
            <Text style={styles.link}>tradingview.com</Text>
          </Pressable>

          <Pressable
            style={styles.close}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close about"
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
    backgroundColor: colors.overlayStrong,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.controlBorder,
    backgroundColor: colors.popupBackground,
    padding: spacing.md,
    gap: spacing.sm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  title: {
    ...typography.title,
    color: colors.textPrimary,
  },
  version: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  meta: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: '600',
  },
  disclosure: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 16,
    marginTop: 2,
  },
  attribution: {
    ...typography.micro,
    color: colors.textMuted,
    lineHeight: 14,
    marginTop: spacing.xs,
  },
  linkHit: {
    minHeight: touchTargets.min,
    justifyContent: 'center',
  },
  link: {
    ...typography.caption,
    color: colors.accentPrimary,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  close: {
    alignSelf: 'flex-end',
    minHeight: touchTargets.min,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    borderRadius: radii.xs,
    backgroundColor: colors.accentPrimary,
  },
  closeText: {
    ...typography.label,
    color: colors.textOnAccent,
    fontWeight: '700',
  },
});
