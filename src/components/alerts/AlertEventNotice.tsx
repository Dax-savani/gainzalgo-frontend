import { StyleSheet, Text, View } from 'react-native';
import { CheckCircle2, Info, Megaphone } from 'lucide-react-native';

import { colors, iconSizes, spacing, typography } from '../../constants/theme';
import type { TransientNoticeKind } from '../../utils/transientNotice';

interface AlertEventNoticeProps {
  message: string;
  kind?: TransientNoticeKind;
  /** Distance from the bottom of the positioning parent. */
  bottomOffset?: number;
}

/**
 * Temporary toast for alert save / signal events.
 * Positioned bottom-center so it does not collide with the EMA toolbar.
 */
export function AlertEventNotice({
  message,
  kind = 'success',
  bottomOffset = spacing[12],
}: AlertEventNoticeProps) {
  const Icon = iconForKind(kind);
  const accent = accentForKind(kind);

  return (
    <View
      style={[styles.root, { bottom: bottomOffset }]}
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      accessibilityRole="text"
      accessibilityLabel={message}
    >
      <View style={[styles.toast, { borderColor: accent.border }]}>
        <Icon color={accent.fg} size={iconSizes.sm} />
        <Text style={[styles.message, { color: accent.fg }]}>{message}</Text>
      </View>
    </View>
  );
}

function iconForKind(kind: TransientNoticeKind) {
  switch (kind) {
    case 'event':
      return Megaphone;
    case 'info':
      return Info;
    case 'success':
    default:
      return CheckCircle2;
  }
}

function accentForKind(kind: TransientNoticeKind): {
  fg: string;
  border: string;
} {
  if (kind === 'event') {
    return {
      fg: colors.accentPrimary,
      border: 'rgba(83,244,69,0.35)',
    };
  }
  return {
    fg: colors.accentPrimary,
    border: 'rgba(83,244,69,0.35)',
  };
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    left: spacing[12],
    right: spacing[12],
    alignItems: 'center',
    zIndex: 20,
    elevation: 20,
  },
  toast: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[8],
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[10],
    borderRadius: 12,
    borderWidth: 1,
    backgroundColor: colors.popupSurface,
  },
  message: {
    flexShrink: 1,
    fontFamily: typography.label.fontFamily,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
});
