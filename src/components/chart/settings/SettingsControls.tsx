import { useEffect, useState, type ReactNode } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Check, ChevronDown, Info } from 'lucide-react-native';

import { COLOR_PALETTE_SWATCHES } from '../../../constants/chartPreferencesDefaults';
import {
  colors,
  iconSizes,
  radii,
  spacing,
  touchTargets,
  typography,
} from '../../../constants/theme';
import { buildRenderableColorPalette } from '../../../utils/colorPalette';
import {
  isValidHexColor,
  normalizeHexColor,
} from '../../../utils/chartPreferencesValidation';

type SelectValue = string | number | null;

export interface SettingsRowProps {
  label: string;
  children: ReactNode;
  info?: string;
  onPress?: () => void;
  disabled?: boolean;
}

export function SettingsRow({
  label,
  children,
  info,
  onPress,
  disabled = false,
}: SettingsRowProps) {
  const content = (
    <>
      <View style={styles.rowLabelWrap}>
        <Text style={[styles.rowLabel, disabled && styles.disabledText]}>
          {label}
        </Text>
        {info ? (
          <View
            accessibilityRole="text"
            accessibilityLabel={info}
            style={styles.infoIcon}
          >
            <Info color={colors.textInformation} size={iconSizes.sm} />
          </View>
        ) : null}
      </View>
      {children}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        style={[styles.row, disabled && styles.disabled]}
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        accessibilityLabel={label}
      >
        {content}
      </Pressable>
    );
  }

  return <View style={[styles.row, disabled && styles.disabled]}>{content}</View>;
}

export interface SettingsCheckboxProps {
  value: boolean;
  onValueChange?: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
}

export function SettingsCheckbox({
  value,
  onValueChange,
  disabled = false,
  accessibilityLabel,
}: SettingsCheckboxProps) {
  return (
    <Pressable
      style={styles.checkboxHit}
      onPress={onValueChange ? () => onValueChange(!value) : undefined}
      disabled={disabled || !onValueChange}
      pointerEvents={onValueChange ? 'auto' : 'none'}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={accessibilityLabel}
    >
      <View style={[styles.checkbox, value && styles.checkboxChecked]}>
        {value ? (
          <Check color={colors.textOnAccent} size={12} strokeWidth={3} />
        ) : null}
      </View>
    </Pressable>
  );
}

export interface SettingsSelectOption<T extends SelectValue> {
  label: string;
  value: T;
}

export interface SettingsSelectProps<T extends SelectValue> {
  value: T;
  options: readonly SettingsSelectOption<T>[];
  onValueChange: (value: T) => void;
  accessibilityLabel?: string;
  disabled?: boolean;
}

export function SettingsSelect<T extends SelectValue>({
  value,
  options,
  onValueChange,
  accessibilityLabel,
  disabled = false,
}: SettingsSelectProps<T>) {
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.value === value);

  return (
    <>
      <Pressable
        style={[styles.select, disabled && styles.disabled]}
        onPress={() => setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityState={{ disabled, expanded: open }}
        accessibilityLabel={accessibilityLabel}
      >
        <Text style={styles.selectText}>{selected?.label ?? String(value)}</Text>
        <ChevronDown color={colors.textInformation} size={iconSizes.sm} />
      </Pressable>

      <Modal
        transparent
        visible={open}
        animationType="fade"
        onRequestClose={() => setOpen(false)}
        statusBarTranslucent
        navigationBarTranslucent
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.optionCard} onPress={(event) => event.stopPropagation()}>
            {options.map((option) => {
              const isSelected = option.value === value;
              return (
                <Pressable
                  key={`${option.label}-${String(option.value)}`}
                  style={[styles.option, isSelected && styles.optionSelected]}
                  onPress={() => {
                    onValueChange(option.value);
                    setOpen(false);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                >
                  <Text
                    style={[
                      styles.optionText,
                      isSelected && styles.optionTextSelected,
                    ]}
                  >
                    {option.label}
                  </Text>
                  {isSelected ? (
                    <Check color={colors.accentPrimary} size={iconSizes.sm} />
                  ) : null}
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

export interface ColorSwatchButtonProps {
  value: string;
  onValueChange: (value: string) => void;
  accessibilityLabel?: string;
  disabled?: boolean;
}

export function ColorSwatchButton({
  value,
  onValueChange,
  accessibilityLabel,
  disabled = false,
}: ColorSwatchButtonProps) {
  const [open, setOpen] = useState(false);
  const [hex, setHex] = useState(value);
  const valid = isValidHexColor(hex);
  const palette = buildRenderableColorPalette(COLOR_PALETTE_SWATCHES, [
    value,
    valid ? hex : null,
  ]);

  useEffect(() => {
    if (open) {
      setHex(value);
    }
  }, [open, value]);

  const commit = () => {
    if (!isValidHexColor(hex)) {
      return;
    }
    onValueChange(normalizeHexColor(hex));
    setOpen(false);
  };

  return (
    <>
      <Pressable
        style={[styles.swatchHit, disabled && styles.disabled]}
        onPress={() => setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        accessibilityLabel={accessibilityLabel}
      >
        <View style={[styles.swatchPreview, { backgroundColor: value }]} />
      </Pressable>

      <Modal
        transparent
        visible={open}
        animationType="fade"
        onRequestClose={() => setOpen(false)}
        statusBarTranslucent
        navigationBarTranslucent
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.colorCard} onPress={(event) => event.stopPropagation()}>
            <Text style={styles.modalTitle}>Choose color</Text>
            <View style={styles.palette}>
              {palette.map((color) => (
                <Pressable
                  key={color}
                  style={styles.paletteHit}
                  onPress={() => setHex(color)}
                  accessibilityRole="button"
                  accessibilityLabel={`Use color ${color}`}
                >
                  <View
                    style={[
                      styles.paletteSwatch,
                      { backgroundColor: color },
                      normalizeHexColor(hex) === color &&
                        styles.paletteSwatchSelected,
                    ]}
                  />
                </Pressable>
              ))}
            </View>
            <TextInput
              value={hex}
              onChangeText={setHex}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={7}
              placeholder="#FFFFFF"
              placeholderTextColor={colors.textMuted}
              selectionColor={colors.accentPrimary}
              style={[styles.hexInput, !valid && styles.hexInputInvalid]}
              accessibilityLabel="Hex color"
            />
            {!valid ? (
              <Text style={styles.errorText}>Enter a 3 or 6 digit hex color.</Text>
            ) : null}
            <View style={styles.modalActions}>
              <Pressable style={styles.modalButton} onPress={() => setOpen(false)}>
                <Text style={styles.modalButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.modalButton, styles.modalButtonPrimary, !valid && styles.disabled]}
                onPress={commit}
                disabled={!valid}
              >
                <Text style={styles.modalButtonPrimaryText}>Apply</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

export interface SettingsFooterProps {
  onRestoreDefaults: () => void;
  onCancel: () => void;
  onOk: () => void;
  okDisabled?: boolean;
}

export function SettingsFooter({
  onRestoreDefaults,
  onCancel,
  onOk,
  okDisabled = false,
}: SettingsFooterProps) {
  return (
    <View style={styles.footer}>
      <Pressable
        style={[styles.footerButton, styles.restoreButton]}
        onPress={onRestoreDefaults}
        accessibilityRole="button"
      >
        <Text style={styles.footerButtonText}>Restore defaults</Text>
      </Pressable>
      <Pressable
        style={styles.footerButton}
        onPress={onCancel}
        accessibilityRole="button"
      >
        <Text style={styles.footerButtonText}>Cancel</Text>
      </Pressable>
      <Pressable
        style={[
          styles.footerButton,
          styles.okButton,
          okDisabled && styles.disabled,
        ]}
        onPress={onOk}
        disabled={okDisabled}
        accessibilityRole="button"
        accessibilityState={{ disabled: okDisabled }}
      >
        <Text style={styles.okButtonText}>Ok</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: touchTargets.min,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[12],
  },
  rowLabelWrap: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[6],
  },
  rowLabel: {
    ...typography.option,
    color: colors.textPrimary,
  },
  infoIcon: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxHit: {
    width: touchTargets.min,
    height: touchTargets.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkbox: {
    width: 16,
    height: 16,
    borderRadius: radii.xs,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.fieldBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    borderColor: colors.accentPrimary,
    backgroundColor: colors.accentPrimary,
  },
  select: {
    minWidth: 116,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[8],
    paddingHorizontal: spacing[12],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.fieldBackground,
  },
  selectText: {
    ...typography.option,
    color: colors.textPrimary,
  },
  swatchHit: {
    width: touchTargets.min,
    height: touchTargets.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchPreview: {
    width: 40,
    height: 28,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.controlBorder,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing[20],
    backgroundColor: colors.overlayStrong,
  },
  optionCard: {
    alignSelf: 'flex-end',
    minWidth: 220,
    maxWidth: '100%',
    padding: spacing[8],
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    backgroundColor: colors.popupBackground,
  },
  option: {
    minHeight: touchTargets.min,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[12],
    paddingHorizontal: spacing[12],
    borderRadius: radii.sm,
  },
  optionSelected: {
    backgroundColor: 'rgba(83,244,69,0.15)',
  },
  optionText: {
    ...typography.option,
    color: colors.textPrimary,
  },
  optionTextSelected: {
    color: colors.accentPrimary,
  },
  colorCard: {
    padding: spacing[16],
    gap: spacing[12],
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    backgroundColor: colors.popupBackground,
  },
  modalTitle: {
    ...typography.sheetTitle,
    color: colors.textPrimary,
  },
  palette: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  paletteHit: {
    width: touchTargets.min,
    height: touchTargets.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paletteSwatch: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.controlBorder,
  },
  paletteSwatchSelected: {
    borderWidth: 2,
    borderColor: colors.accentPrimary,
  },
  hexInput: {
    height: 44,
    paddingHorizontal: spacing[12],
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.fieldBackground,
    color: colors.textPrimary,
    ...typography.input,
  },
  hexInputInvalid: {
    borderColor: colors.candleBearish,
  },
  errorText: {
    ...typography.caption,
    color: colors.candleBearish,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing[8],
  },
  modalButton: {
    minHeight: touchTargets.min,
    minWidth: 88,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[12],
    borderRadius: radii.sm,
  },
  modalButtonPrimary: {
    backgroundColor: 'rgba(83,244,69,0.15)',
  },
  modalButtonText: {
    ...typography.option,
    color: colors.textPrimary,
  },
  modalButtonPrimaryText: {
    ...typography.option,
    color: colors.accentPrimary,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing[4],
    paddingTop: spacing[12],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.controlBorder,
  },
  footerButton: {
    minHeight: touchTargets.min,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[12],
    borderRadius: radii.sm,
  },
  restoreButton: {
    marginRight: 'auto',
    paddingHorizontal: spacing[4],
  },
  footerButtonText: {
    ...typography.smallControl,
    color: colors.textInformation,
  },
  okButton: {
    minWidth: 64,
    backgroundColor: 'rgba(83,244,69,0.15)',
  },
  okButtonText: {
    ...typography.option,
    color: colors.accentPrimary,
  },
  disabled: {
    opacity: 0.45,
  },
  disabledText: {
    color: colors.textMuted,
  },
});
