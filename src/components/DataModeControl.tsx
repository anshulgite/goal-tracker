/**
 * Subtle `DEMO` badge + gear icon opening a clean Real/Demo Data Profile sheet.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useAppData } from '@/context/AppDataContext';
import { useAppTheme } from '@/context/ThemeContext';
import type { DataMode } from '@/types';

export function DemoModeBadge() {
  const { dataMode } = useAppData();
  const { colors } = useAppTheme();

  if (dataMode !== 'demo') return null;

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: colors.card, borderColor: colors.goal },
      ]}>
      <Text style={[styles.badgeText, { color: colors.goal }]}>DEMO</Text>
    </View>
  );
}

export function DataModeButton() {
  const { colors, isDark } = useAppTheme();
  const { dataMode, switchDataMode, resetDemoData } = useAppData();
  const [open, setOpen] = useState<boolean>(false);
  const [resetDone, setResetDone] = useState<boolean>(false);

  const onAccentText = isDark ? colors.background : colors.card;

  const handleSelectMode = async (mode: DataMode) => {
    if (mode === dataMode) return;
    setResetDone(false);
    await switchDataMode(mode);
  };

  const handleResetDemo = async () => {
    await resetDemoData();
    setResetDone(true);
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Data mode settings"
        hitSlop={8}
        onPress={() => {
          setResetDone(false);
          setOpen(true);
        }}
        style={({ pressed }) => [
          styles.iconButton,
          {
            backgroundColor: colors.card,
            borderColor: dataMode === 'demo' ? colors.goal : colors.border,
          },
          pressed && styles.pressed,
        ]}>
        <Ionicons
          name="settings-outline"
          size={19}
          color={dataMode === 'demo' ? colors.goal : colors.text}
        />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable
            onPress={(event) => event.stopPropagation()}
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}>
            <View style={styles.headerRow}>
              <Text style={[styles.title, { color: colors.text }]}>Data Profile</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close settings"
                hitSlop={8}
                onPress={() => setOpen(false)}>
                <Ionicons name="close" size={20} color={colors.muted} />
              </Pressable>
            </View>

            <Text style={[styles.description, { color: colors.muted }]}>
              Real and Demo datasets are stored separately on your device so you can
              preview sample analytics without affecting personal tracking.
            </Text>

            <View
              style={[
                styles.switchContainer,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}>
              {(['real', 'demo'] as const).map((mode) => {
                const isActive = dataMode === mode;
                const activeColor = mode === 'real' ? colors.habit : colors.goal;
                return (
                  <Pressable
                    key={mode}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: isActive }}
                    onPress={() => void handleSelectMode(mode)}
                    style={({ pressed }) => [
                      styles.switchItem,
                      isActive && {
                        backgroundColor: colors.card,
                        borderColor: colors.border,
                      },
                      pressed && styles.pressed,
                    ]}>
                    <Text
                      style={[
                        styles.switchLabel,
                        { color: isActive ? activeColor : colors.muted },
                        isActive && styles.switchLabelActive,
                      ]}>
                      {mode === 'real' ? 'Real Data' : 'Demo Data'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {dataMode === 'demo' ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => void handleResetDemo()}
                style={({ pressed }) => [
                  styles.resetButton,
                  { borderColor: colors.goal },
                  pressed && styles.pressed,
                ]}>
                <Ionicons name="refresh-outline" size={16} color={colors.goal} />
                <Text style={[styles.resetText, { color: colors.goal }]}>
                  {resetDone ? 'Demo data reset!' : 'Reset demo data'}
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              onPress={() => setOpen(false)}
              style={({ pressed }) => [
                styles.doneButton,
                { backgroundColor: dataMode === 'demo' ? colors.goal : colors.habit },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.doneText, { color: onAccentText }]}>Done</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.one + Spacing.half,
    paddingVertical: 2,
    alignSelf: 'center',
  },
  badgeText: {
    ...Typography.caption,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...Typography.subtitle,
    fontSize: 18,
    lineHeight: 24,
  },
  description: {
    ...Typography.caption,
    lineHeight: 18,
  },
  switchContainer: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.one,
    gap: Spacing.one,
  },
  switchItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.two + Spacing.half,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  switchLabel: {
    ...Typography.label,
    fontWeight: '500',
  },
  switchLabelActive: {
    fontWeight: '700',
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one + Spacing.half,
    borderWidth: 1.25,
    borderRadius: Radius.md,
    paddingVertical: Spacing.two + Spacing.half,
  },
  resetText: {
    ...Typography.label,
    fontWeight: '600',
  },
  doneButton: {
    borderRadius: Radius.md,
    paddingVertical: Spacing.two + Spacing.half,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: {
    ...Typography.label,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
