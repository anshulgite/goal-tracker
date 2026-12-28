/**
 * Reusable theme-aware bottom Action Sheet modal.
 * Replaces jarring native Alert.alert action menus on Android, iOS, and Web.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/hooks/useThemeColors';

type IoniconName = ComponentProps<typeof Ionicons>['name'];

export interface ActionSheetItem {
  key: string;
  label: string;
  icon?: IoniconName;
  accentColor?: string;
  destructive?: boolean;
  onPress: () => void;
}

export interface ActionSheetModalProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  actions: readonly ActionSheetItem[];
  onClose: () => void;
}

export function ActionSheetModal({
  visible,
  title,
  subtitle = 'Choose an action',
  actions,
  onClose,
}: ActionSheetModalProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={(event) => event.stopPropagation()}
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              paddingBottom: Math.max(insets.bottom, Spacing.three),
            },
          ]}>
          {/* Drag Handle */}
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: colors.border }]} />
          </View>

          {/* Header */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={[styles.subtitle, { color: colors.muted }]}>{subtitle}</Text>
            ) : null}
          </View>

          {/* Action Rows */}
          <View
            style={[
              styles.actionsGroup,
              { borderColor: colors.border, backgroundColor: colors.card },
            ]}>
            {actions.map((action, index) => {
              const isLast = index === actions.length - 1;
              const itemColor = action.destructive
                ? colors.danger
                : action.accentColor ?? colors.text;

              return (
                <Pressable
                  key={action.key}
                  accessibilityRole="button"
                  onPress={() => {
                    onClose();
                    action.onPress();
                  }}
                  style={({ pressed }) => [
                    styles.actionRow,
                    !isLast && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: colors.border,
                    },
                    pressed && { backgroundColor: colors.background },
                  ]}>
                  {action.icon ? (
                    <Ionicons name={action.icon} size={20} color={itemColor} />
                  ) : null}
                  <Text
                    style={[
                      styles.actionLabel,
                      { color: itemColor },
                      action.destructive && styles.destructiveLabel,
                    ]}>
                    {action.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Cancel Button */}
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={({ pressed }) => [
              styles.cancelButton,
              { backgroundColor: colors.background },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.cancelLabel, { color: colors.muted }]}>Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    gap: Spacing.three,
  },
  handleWrap: {
    alignItems: 'center',
    paddingVertical: Spacing.half,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: Radius.full,
  },
  header: {
    gap: 2,
    paddingHorizontal: Spacing.half,
  },
  title: {
    ...Typography.subtitle,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
  },
  subtitle: {
    ...Typography.caption,
  },
  actionsGroup: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.half,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  actionLabel: {
    ...Typography.body,
    fontWeight: '600',
  },
  destructiveLabel: {
    fontWeight: '700',
  },
  cancelButton: {
    borderRadius: Radius.lg,
    paddingVertical: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelLabel: {
    ...Typography.body,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
