import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { DRAWING_TEXT_MAX_LENGTH } from '../../constants/drawingToolsCatalog';
import {
  colors,
  radii,
  spacing,
  touchTargets,
  typography,
} from '../../constants/theme';
import { validateAnnotationText } from '../../utils/drawingGeometry';

interface AnnotationTextDialogProps {
  visible: boolean;
  title: string;
  initialValue?: string;
  onCancel: () => void;
  onSubmit: (text: string) => void;
}

export function AnnotationTextDialog({
  visible,
  title,
  initialValue = '',
  onCancel,
  onSubmit,
}: AnnotationTextDialogProps) {
  const [text, setText] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setText(initialValue);
      setError(null);
    }
  }, [initialValue, visible]);

  const submit = () => {
    const validationError = validateAnnotationText(text, DRAWING_TEXT_MAX_LENGTH);
    if (validationError) {
      setError(validationError);
      return;
    }
    onSubmit(text.trim());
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
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.root}
      >
        <Pressable style={styles.backdrop} onPress={onCancel} />
        <View style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          <TextInput
            value={text}
            onChangeText={(next) => {
              setText(next);
              setError(null);
            }}
            placeholder="Enter text"
            placeholderTextColor={colors.textMuted}
            selectionColor={colors.accentPrimary}
            style={styles.input}
            maxLength={DRAWING_TEXT_MAX_LENGTH}
            autoFocus
            multiline
            accessibilityLabel={title}
          />
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <View style={styles.actions}>
            <Pressable style={styles.button} onPress={onCancel}>
              <Text style={styles.buttonText}>Cancel</Text>
            </Pressable>
            <Pressable style={[styles.button, styles.ok]} onPress={submit}>
              <Text style={styles.okText}>Ok</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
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
    fontWeight: '700',
    color: colors.textWhite,
  },
  input: {
    minHeight: 88,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.fieldBorder,
    backgroundColor: colors.fieldBackground,
    color: colors.textPrimary,
    paddingHorizontal: spacing[12],
    paddingVertical: spacing[8],
    textAlignVertical: 'top',
    ...typography.input,
  },
  error: {
    ...typography.caption,
    color: colors.candleBearish,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing[8],
  },
  button: {
    flex: 1,
    minHeight: touchTargets.min,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    backgroundColor: '#101014',
  },
  buttonText: {
    ...typography.option,
    color: colors.textPrimary,
  },
  ok: {
    borderColor: 'rgba(83,244,69,0.35)',
    backgroundColor: 'rgba(83,244,69,0.12)',
  },
  okText: {
    ...typography.option,
    color: colors.accentPrimary,
  },
});
