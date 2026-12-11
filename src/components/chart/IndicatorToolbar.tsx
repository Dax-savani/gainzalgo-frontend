import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Bell,
  CircleHelp,
  Eye,
  EyeOff,
  MoreHorizontal,
  Settings,
  X,
} from 'lucide-react-native';

import {
  colors,
  iconSizes,
  radii,
  spacing,
  touchTargets,
  typography,
} from '../../constants/theme';
import { DEMO_STRATEGY_LABEL } from '../../types/signals';

interface IndicatorToolbarProps {
  onOpenAlerts?: () => void;
  onOpenSettings?: () => void;
  onOpenAbout?: () => void;
  visible?: boolean;
  indicatorsVisible?: boolean;
  onToggleIndicatorsVisible?: () => void;
  onHide?: () => void;
  /** Clears the overlaid OHLC block sitting above the toolbar. */
  topOffset?: number;
}

/** Vertical-only expansion to ~48 height; no horizontal overlap between icons. */
const ICON_HIT_SLOP = { top: 6, bottom: 6, left: 0, right: 0 } as const;

/**
 * Compact chart-relative MA 20/44 indicator chrome (not proprietary V2 Alpha).
 */
export function IndicatorToolbar({
  onOpenAlerts,
  onOpenSettings,
  onOpenAbout,
  visible = true,
  indicatorsVisible = true,
  onToggleIndicatorsVisible,
  onHide,
  topOffset = spacing[8],
}: IndicatorToolbarProps) {
  const [overflowOpen, setOverflowOpen] = useState(false);

  if (!visible) {
    return null;
  }

  return (
    <>
      <View
        style={[styles.root, { top: Math.max(spacing[8], topOffset) }]}
        pointerEvents="box-none"
        accessibilityRole="summary"
        accessibilityLabel={`${DEMO_STRATEGY_LABEL} indicator toolbar`}
      >
        <View style={styles.bar}>
          <View style={styles.left}>
            <View style={styles.statusDot} />
            <Text style={styles.product} numberOfLines={1}>
              {DEMO_STRATEGY_LABEL}
            </Text>
          </View>

          <View style={styles.right}>
            <Pressable
              onPress={onToggleIndicatorsVisible}
              disabled={!onToggleIndicatorsVisible}
              style={styles.iconHit}
              hitSlop={ICON_HIT_SLOP}
              accessibilityRole="button"
              accessibilityLabel={
                indicatorsVisible ? 'Hide indicator signals' : 'Show indicator signals'
              }
              accessibilityState={{
                disabled: !onToggleIndicatorsVisible,
                selected: indicatorsVisible,
              }}
            >
              {indicatorsVisible ? (
                <Eye color={colors.textMuted} size={iconSizes.sm} strokeWidth={2} />
              ) : (
                <EyeOff color={colors.textMuted} size={iconSizes.sm} strokeWidth={2} />
              )}
            </Pressable>

            <Pressable
              onPress={onOpenSettings}
              disabled={!onOpenSettings}
              style={styles.iconHit}
              hitSlop={ICON_HIT_SLOP}
              accessibilityRole="button"
              accessibilityLabel="Open indicator settings"
              accessibilityState={{ disabled: !onOpenSettings }}
            >
              <Settings color={colors.textMuted} size={iconSizes.sm} strokeWidth={2} />
            </Pressable>

            <Pressable
              onPress={onOpenAlerts}
              disabled={!onOpenAlerts}
              style={styles.iconHit}
              hitSlop={ICON_HIT_SLOP}
              accessibilityRole="button"
              accessibilityLabel="Open alerts"
              accessibilityState={{ disabled: !onOpenAlerts }}
            >
              <Bell
                color={onOpenAlerts ? colors.textPrimary : colors.textMuted}
                size={iconSizes.sm}
                strokeWidth={2}
              />
            </Pressable>

            <Pressable
              onPress={() => setOverflowOpen(true)}
              style={styles.iconHit}
              hitSlop={ICON_HIT_SLOP}
              accessibilityRole="button"
              accessibilityLabel="Indicator options"
            >
              <MoreHorizontal
                color={colors.textMuted}
                size={iconSizes.sm}
                strokeWidth={2}
              />
            </Pressable>
          </View>
        </View>
      </View>

      <Modal
        transparent
        visible={overflowOpen}
        animationType="fade"
        onRequestClose={() => setOverflowOpen(false)}
      >
        <Pressable
          style={styles.overflowBackdrop}
          onPress={() => setOverflowOpen(false)}
        >
          <View style={styles.overflowMenu}>
            <Pressable
              style={styles.overflowItem}
              disabled={!onToggleIndicatorsVisible}
              onPress={() => {
                setOverflowOpen(false);
                onToggleIndicatorsVisible?.();
              }}
              accessibilityRole="button"
              accessibilityLabel={indicatorsVisible ? 'Hide signals' : 'Show signals'}
            >
              {indicatorsVisible ? (
                <EyeOff color={colors.textPrimary} size={iconSizes.sm} />
              ) : (
                <Eye color={colors.textPrimary} size={iconSizes.sm} />
              )}
              <Text style={styles.overflowText}>
                {indicatorsVisible ? 'Hide signals' : 'Show signals'}
              </Text>
            </Pressable>
            <View style={styles.overflowDivider} />
            <Pressable
              style={styles.overflowItem}
              disabled={!onHide}
              onPress={() => {
                setOverflowOpen(false);
                onHide?.();
              }}
              accessibilityRole="button"
              accessibilityLabel="Hide indicator toolbar"
              accessibilityState={{ disabled: !onHide }}
            >
              <X
                color={onHide ? colors.textPrimary : colors.textMuted}
                size={iconSizes.sm}
              />
              <Text
                style={[
                  styles.overflowText,
                  !onHide && styles.overflowTextDisabled,
                ]}
              >
                Hide toolbar
              </Text>
            </Pressable>
            <View style={styles.overflowDivider} />
            <Pressable
              style={styles.overflowItem}
              disabled={!onOpenAbout}
              onPress={() => {
                setOverflowOpen(false);
                onOpenAbout?.();
              }}
              accessibilityRole="button"
              accessibilityLabel="About"
              accessibilityState={{ disabled: !onOpenAbout }}
            >
              <CircleHelp
                color={onOpenAbout ? colors.textPrimary : colors.textMuted}
                size={iconSizes.sm}
              />
              <Text
                style={[
                  styles.overflowText,
                  !onOpenAbout && styles.overflowTextDisabled,
                ]}
              >
                About
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    left: spacing[8],
    right: spacing[8],
    zIndex: 4,
  },
  bar: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    minHeight: touchTargets.min,
    backgroundColor: 'transparent',
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minWidth: 0,
    flexShrink: 1,
    paddingRight: spacing[2],
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 99,
    backgroundColor: colors.accentPrimary,
  },
  product: {
    fontFamily: typography.compact.fontFamily,
    fontSize: 11,
    lineHeight: 16.5,
    fontWeight: '600',
    color: colors.textPrimary,
    flexShrink: 1,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
  },
  iconHit: {
    width: touchTargets.min,
    height: touchTargets.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overflowBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-start',
    paddingTop: 120,
    paddingHorizontal: spacing[16],
  },
  overflowMenu: {
    alignSelf: 'flex-start',
    minWidth: 200,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    backgroundColor: colors.popupBackground,
    overflow: 'hidden',
  },
  overflowItem: {
    minHeight: touchTargets.min,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[8],
    paddingHorizontal: spacing[12],
  },
  overflowDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.controlBorder,
  },
  overflowText: {
    ...typography.label,
    color: colors.textPrimary,
  },
  overflowTextDisabled: {
    color: colors.textMuted,
  },
});
