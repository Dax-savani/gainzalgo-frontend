import { useRef } from 'react';
import {
  Modal,
  Pressable,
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

export type ConfirmDialogVariant = 'default' | 'destructive';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmDialogVariant;
  confirming?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  testID?: string;
}

/**
 * GainzAlgo-themed confirmation dialog.
 * Replaces white native Alert.alert for app-owned destructive confirms.
 */
export function ConfirmDialog({
  visible,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'default',
  confirming = false,
  onConfirm,
  onCancel,
  testID,
}: ConfirmDialogProps) {
  const lockedRef = useRef(false);

  const handleConfirm = () => {
    if (confirming || lockedRef.current) {
      return;
    }
    lockedRef.current = true;
    try {
      onConfirm();
    } finally {
      // Unlock on next open cycle; parent typically hides this dialog immediately.
      lockedRef.current = false;
    }
  };

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={styles.root} testID={testID}>
        <Pressable
          style={styles.backdrop}
          onPress={onCancel}
          accessibilityRole="button"
          accessibilityLabel="Dismiss confirmation"
        />
        <View
          style={styles.card}
          accessibilityRole="alert"
          accessibilityViewIsModal
        >
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.description}>{description}</Text>
          <View style={styles.actions}>
            <Pressable
              style={styles.cancelButton}
              onPress={onCancel}
              accessibilityRole="button"
              accessibilityLabel={cancelLabel}
            >
              <Text style={styles.cancelText}>{cancelLabel}</Text>
            </Pressable>
            <Pressable
              style={[
                styles.confirmButton,
                variant === 'destructive' && styles.confirmDestructive,
                confirming && styles.disabled,
              ]}
              onPress={handleConfirm}
              disabled={confirming}
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
              accessibilityState={{ disabled: confirming }}
            >
              <Text
                style={[
                  styles.confirmText,
                  variant === 'destructive' && styles.confirmTextDestructive,
                ]}
              >
                {confirmLabel}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing[20],
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.overlayStrong,
  },
  card: {
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.popupBorder,
    backgroundColor: colors.popupBackground,
    padding: spacing[20],
    gap: spacing[12],
  },
  title: {
    fontFamily: typography.sheetTitle.fontFamily,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    color: colors.textWhite,
  },
  description: {
    fontFamily: typography.caption.fontFamily,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
    color: colors.textMuted,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing[8],
    marginTop: spacing[4],
  },
  cancelButton: {
    flex: 1,
    minHeight: touchTargets.min,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[12],
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    backgroundColor: '#101014',
  },
  cancelText: {
    fontFamily: typography.option.fontFamily,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    color: colors.textPrimary,
  },
  confirmButton: {
    flex: 1,
    minHeight: touchTargets.min,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[12],
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(83,244,69,0.35)',
    backgroundColor: 'rgba(83,244,69,0.12)',
  },
  confirmDestructive: {
    borderColor: 'rgba(255,77,109,0.45)',
    backgroundColor: 'rgba(255,77,109,0.12)',
  },
  confirmText: {
    fontFamily: typography.option.fontFamily,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
    color: colors.accentPrimary,
  },
  confirmTextDestructive: {
    color: colors.candleBearish,
  },
  disabled: {
    opacity: 0.5,
  },
});
