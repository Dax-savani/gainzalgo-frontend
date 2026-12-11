import { Lock, LockOpen, Trash2, X } from 'lucide-react-native';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';

import { COLOR_PALETTE_SWATCHES } from '../../constants/chartPreferencesDefaults';
import {
  colors,
  iconSizes,
  radii,
  spacing,
  touchTargets,
  typography,
} from '../../constants/theme';
import type { DrawingAppearance } from '../../types/drawings';
import type { DrawingLineStyle } from '../../types/chartPreferences';
import { verticalHitSlopToReachMinTouch } from '../../utils/touchTargetLayout';

/** Vertical-only pad so 36dp chrome reaches 48dp without overlapping neighbors (gap: 4). */
const STYLE_HIT_SLOP = verticalHitSlopToReachMinTouch(36);

interface DrawingStyleToolbarProps {
  visible: boolean;
  appearance: DrawingAppearance;
  locked: boolean;
  onChangeAppearance: (patch: Partial<DrawingAppearance>) => void;
  onToggleLock: () => void;
  onDelete: () => void;
  onClose: () => void;
}

const WIDTHS = [1, 2, 3, 4] as const;
const STYLES: Array<{ id: DrawingLineStyle; label: string }> = [
  { id: 'solid', label: '—' },
  { id: 'dashed', label: '- -' },
  { id: 'dotted', label: '···' },
];

/**
 * Compact floating toolbar matching the website drawing selection chrome.
 */
export function DrawingStyleToolbar({
  visible,
  appearance,
  locked,
  onChangeAppearance,
  onToggleLock,
  onDelete,
  onClose,
}: DrawingStyleToolbarProps) {
  const [colorOpen, setColorOpen] = useState(false);

  if (!visible) {
    return null;
  }

  return (
    <>
      <View style={styles.root} pointerEvents="box-none">
        <View
          style={styles.bar}
          accessibilityRole="toolbar"
          accessibilityLabel="Drawing style"
        >
          <Pressable
            onPress={() => setColorOpen(true)}
            style={styles.colorSwatch}
            accessibilityRole="button"
            accessibilityLabel={`Line color ${appearance.color}. Open color picker`}
            hitSlop={STYLE_HIT_SLOP}
          >
            <View
              style={[styles.colorDot, { backgroundColor: appearance.color }]}
            />
          </Pressable>

          {WIDTHS.map((width) => {
            const selected = appearance.lineWidth === width;
            return (
              <Pressable
                key={width}
                onPress={() => onChangeAppearance({ lineWidth: width })}
                style={[styles.widthHit, selected && styles.widthSelected]}
                accessibilityRole="button"
                accessibilityLabel={`Line width ${width}px`}
                accessibilityState={{ selected }}
                hitSlop={STYLE_HIT_SLOP}
              >
                <View
                  style={[
                    styles.widthSample,
                    { height: Math.max(1, width), width: 18 },
                  ]}
                />
                <Text style={styles.widthLabel}>{width}</Text>
              </Pressable>
            );
          })}

          {STYLES.map((style) => {
            const selected = appearance.lineStyle === style.id;
            return (
              <Pressable
                key={style.id}
                onPress={() => onChangeAppearance({ lineStyle: style.id })}
                style={[styles.styleHit, selected && styles.styleSelected]}
                accessibilityRole="button"
                accessibilityLabel={`Line style ${style.id}`}
                accessibilityState={{ selected }}
                hitSlop={STYLE_HIT_SLOP}
              >
                <Text style={styles.styleLabel}>{style.label}</Text>
              </Pressable>
            );
          })}

          <Pressable
            onPress={onToggleLock}
            style={styles.iconHit}
            accessibilityRole="button"
            accessibilityLabel={locked ? 'Unlock drawing' : 'Lock drawing'}
            accessibilityState={{ selected: locked }}
            hitSlop={STYLE_HIT_SLOP}
          >
            {locked ? (
              <Lock color={colors.accentPrimary} size={iconSizes.sm} />
            ) : (
              <LockOpen color={colors.textPrimary} size={iconSizes.sm} />
            )}
          </Pressable>

          <Pressable
            onPress={onDelete}
            style={styles.iconHit}
            accessibilityRole="button"
            accessibilityLabel="Delete drawing"
            hitSlop={STYLE_HIT_SLOP}
          >
            <Trash2 color={colors.candleBearish} size={iconSizes.sm} />
          </Pressable>

          <Pressable
            onPress={onClose}
            style={styles.iconHit}
            accessibilityRole="button"
            accessibilityLabel="Deselect drawing"
            hitSlop={STYLE_HIT_SLOP}
          >
            <X color={colors.textSecondary} size={iconSizes.sm} />
          </Pressable>
        </View>
      </View>

      <Modal
        transparent
        visible={colorOpen}
        animationType="fade"
        onRequestClose={() => setColorOpen(false)}
      >
        <Pressable
          style={styles.colorBackdrop}
          onPress={() => setColorOpen(false)}
          accessibilityRole="button"
          accessibilityLabel="Dismiss color picker"
        >
          <View style={styles.colorSheet}>
            <Text style={styles.colorTitle}>Line color</Text>
            <View style={styles.colorGrid}>
              {COLOR_PALETTE_SWATCHES.map((swatch) => (
                <Pressable
                  key={swatch}
                  onPress={() => {
                    onChangeAppearance({ color: swatch });
                    setColorOpen(false);
                  }}
                  style={[
                    styles.paletteSwatch,
                    { backgroundColor: swatch },
                    appearance.color.toLowerCase() === swatch.toLowerCase() &&
                      styles.paletteSelected,
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={`Use color ${swatch}`}
                />
              ))}
            </View>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    top: spacing[8],
    left: spacing[8],
    right: spacing[8],
    zIndex: 6,
    alignItems: 'flex-start',
  },
  bar: {
    maxWidth: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    backgroundColor: 'rgba(10,10,13,0.94)',
  },
  colorSwatch: {
    // Visual chrome stays 36dp; hitSlop expands interactive area to 48dp.
    width: touchTargets.min * 0.75,
    height: touchTargets.min * 0.75,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: '#FFFFFF66',
  },
  widthHit: {
    minWidth: 28,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderRadius: radii.sm,
  },
  widthSelected: {
    backgroundColor: colors.accentGlow,
  },
  widthSample: {
    backgroundColor: colors.textPrimary,
    borderRadius: 1,
    marginBottom: 2,
  },
  widthLabel: {
    fontFamily: typography.compact.fontFamily,
    fontSize: 9,
    color: colors.textMuted,
  },
  styleHit: {
    minWidth: 32,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderRadius: radii.sm,
  },
  styleSelected: {
    backgroundColor: colors.accentGlow,
  },
  styleLabel: {
    fontFamily: typography.option.fontFamily,
    fontSize: 11,
    color: colors.textPrimary,
  },
  iconHit: {
    width: touchTargets.min * 0.75,
    height: touchTargets.min * 0.75,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
    padding: spacing[16],
  },
  colorSheet: {
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    backgroundColor: colors.popupBackground,
    padding: spacing[16],
  },
  colorTitle: {
    fontFamily: typography.option.fontFamily,
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing[12],
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  paletteSwatch: {
    width: touchTargets.min,
    height: touchTargets.min,
    borderRadius: touchTargets.min / 2,
    borderWidth: 1,
    borderColor: '#FFFFFF33',
  },
  paletteSelected: {
    borderColor: colors.accentPrimary,
    borderWidth: 2,
  },
});
