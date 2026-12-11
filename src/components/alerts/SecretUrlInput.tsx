import { useEffect, useRef, useState, type ElementRef } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';

import {
  colors,
  iconSizes,
  touchTargets,
  typography,
} from '../../constants/theme';
import { webhookUrlKeyboardType } from '../../utils/secretUrlInput';

interface SecretUrlInputProps
  extends Omit<TextInputProps, 'secureTextEntry' | 'style' | 'keyboardType'> {
  value: string;
  onChangeText: (value: string) => void;
  accessibilityLabel: string;
  /**
   * When this value changes (e.g. Alerts sheet open session), visibility
   * resets to masked. Saved destination cards are unaffected.
   */
  resetToken?: string | number | boolean;
}

/**
 * Webhook URL field: masked by default with Eye / Eye-off reveal.
 * Android remounts the TextInput on visibility toggles so secureTextEntry
 * applies reliably; we restore focus afterward when the field was focused.
 */
export function SecretUrlInput({
  value,
  onChangeText,
  accessibilityLabel,
  onFocus,
  onBlur,
  onSelectionChange,
  resetToken,
  ...rest
}: SecretUrlInputProps) {
  const [isVisible, setIsVisible] = useState(false);
  const inputRef = useRef<ElementRef<typeof TextInput> | null>(null);
  const focusedRef = useRef(false);
  const restoreFocusRef = useRef(false);
  const selectionRef = useRef({ start: 0, end: 0 });

  useEffect(() => {
    setIsVisible(false);
  }, [resetToken]);

  useEffect(() => {
    if (!restoreFocusRef.current) {
      return;
    }
    restoreFocusRef.current = false;
    const selection = selectionRef.current;
    const handle = requestAnimationFrame(() => {
      inputRef.current?.focus();
      // Remount clears native selection — restore cursor after focus.
      inputRef.current?.setNativeProps({ selection });
    });
    return () => cancelAnimationFrame(handle);
  }, [isVisible]);

  return (
    <View style={styles.wrap}>
      <TextInput
        {...rest}
        ref={inputRef}
        // Remount on toggle so Android reapplies secureTextEntry reliably.
        key={isVisible ? 'url-visible' : 'url-hidden'}
        style={styles.input}
        value={value}
        onChangeText={onChangeText}
        onFocus={(event) => {
          focusedRef.current = true;
          onFocus?.(event);
        }}
        onBlur={(event) => {
          focusedRef.current = false;
          onBlur?.(event);
        }}
        onSelectionChange={(event) => {
          selectionRef.current = event.nativeEvent.selection;
          onSelectionChange?.(event);
        }}
        secureTextEntry={!isVisible}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        textContentType="none"
        importantForAutofill="no"
        keyboardType={webhookUrlKeyboardType(Platform.OS)}
        spellCheck={false}
        accessibilityLabel={accessibilityLabel}
      />
      <Pressable
        onPress={() => {
          restoreFocusRef.current = focusedRef.current;
          setIsVisible((current) => !current);
        }}
        style={styles.toggle}
        accessibilityRole="button"
        accessibilityState={{ checked: isVisible }}
        accessibilityLabel={isVisible ? 'Hide webhook URL' : 'Show webhook URL'}
        hitSlop={8}
      >
        {isVisible ? (
          <EyeOff
            color={colors.textSecondary}
            size={iconSizes.md}
            strokeWidth={1.75}
          />
        ) : (
          <Eye
            color={colors.textSecondary}
            size={iconSizes.md}
            strokeWidth={1.75}
          />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: touchTargets.min,
    borderWidth: 1,
    borderColor: '#60616B',
    borderRadius: 8,
    backgroundColor: '#050508',
    paddingRight: 4,
  },
  input: {
    flex: 1,
    minHeight: touchTargets.min,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.textPrimary,
    fontFamily: typography.option.fontFamily,
    fontSize: 16,
    fontWeight: '500',
  },
  toggle: {
    width: touchTargets.min,
    height: touchTargets.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
