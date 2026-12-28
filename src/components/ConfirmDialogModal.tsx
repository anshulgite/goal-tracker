/**
 * Reusable theme-aware centered confirmation dialog modal.
 * Used for deleting Habits, Goals, and Goal Logs without harsh white system alerts.
 */

import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';

export interface ConfirmDialogModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialogModal({
  visible,
  title,
  message,
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmDialogModalProps) {
  const { colors, isDark } = useAppTheme();
  const confirmBg = destructive ? colors.danger : colors.habit;
  const confirmTextColor = isDark ? colors.background : colors.card;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel}>
        <Pressable
          onPress={(event) => event.stopPropagation()}
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}>
          <View style={styles.textBlock}>
            <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
            <Text style={[styles.message, { color: colors.muted }]}>{message}</Text>
          </View>

          <View style={styles.buttonsRow}>
            <Pressable
              accessibilityRole="button"
              onPress={onCancel}
              style={({ pressed }) => [
                styles.button,
                styles.cancelButton,
                { borderColor: colors.border, backgroundColor: colors.background },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.cancelText, { color: colors.text }]}>
                {cancelLabel}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onCancel();
                onConfirm();
              }}
              style={({ pressed }) => [
                styles.button,
                { backgroundColor: confirmBg },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.confirmText, { color: confirmTextColor }]}>
                {confirmLabel}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderWidth: 1,
    borderRadius: 20,
    padding: Spacing.three + Spacing.one,
    gap: Spacing.three + Spacing.one,
  },
  textBlock: {
    gap: Spacing.one + Spacing.half,
  },
  title: {
    ...Typography.subtitle,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
  },
  message: {
    ...Typography.label,
    fontWeight: '400',
    lineHeight: 20,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  button: {
    flex: 1,
    borderRadius: Radius.md,
    paddingVertical: Spacing.two + Spacing.half,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    borderWidth: 1,
  },
  cancelText: {
    ...Typography.label,
    fontWeight: '600',
  },
  confirmText: {
    ...Typography.label,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
