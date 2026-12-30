/**
 * Subtle `DEMO` badge + gear icon opening the Data Profile & Excel Backup sheet.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ConfirmDialogModal } from '@/components/ConfirmDialogModal';
import { DaytileLogo } from '@/components/DaytileLogo';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { useAppData, type ImportStrategy } from '@/context/AppDataContext';
import { useAppTheme } from '@/context/ThemeContext';
import { sendTestNotification } from '@/services/notificationService';
import type { DataMode } from '@/types';

function showFeedback(title: string, message: string) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.alert(`${title}\n\n${message}`);
    }
    return;
  }
  Alert.alert(title, message);
}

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
  const {
    dataMode,
    switchDataMode,
    resetDemoData,
    exportCurrentData,
    importIntoCurrentMode,
  } = useAppData();
  const [open, setOpen] = useState<boolean>(false);
  const [resetDone, setResetDone] = useState<boolean>(false);
  const [busyAction, setBusyAction] = useState<'export' | 'import' | 'notify' | null>(null);
  const [notifyStatus, setNotifyStatus] = useState<string | null>(null);
  const [permissionModalOpen, setPermissionModalOpen] = useState<boolean>(false);

  const onAccentText = isDark ? colors.background : colors.card;
  const activeAccent = dataMode === 'demo' ? colors.goal : colors.habit;

  const handleSelectMode = async (mode: DataMode) => {
    if (mode === dataMode || busyAction) return;
    setResetDone(false);
    await switchDataMode(mode);
  };

  const handleResetDemo = async () => {
    if (busyAction) return;
    await resetDemoData();
    setResetDone(true);
  };

  const handleTestNotification = async () => {
    if (busyAction) return;
    setBusyAction('notify');
    setNotifyStatus(null);
    try {
      const result = await sendTestNotification();
      if (result === 'scheduled') {
        setNotifyStatus('Test notification scheduled — arriving in 2 seconds!');
      } else if (result === 'permission_denied') {
        setPermissionModalOpen(true);
      } else {
        setNotifyStatus('Local notifications require the Android or iOS app.');
      }
    } catch {
      setNotifyStatus('Could not schedule test notification.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleExport = async () => {
    if (busyAction) return;
    setBusyAction('export');
    try {
      const result = await exportCurrentData();
      const s = result.summary;
      showFeedback(
        'Backup exported',
        `Saved ${result.fileName}\n\n• ${s.habitsCount} habits (${s.habitLogsCount} logs)\n• ${s.goalsCount} goals (${s.goalLogsCount} logs)\n• ${s.moodsCount} moods\n• ${s.tasksCount} tasks`
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to export Excel backup.';
      showFeedback('Export failed', message);
    } finally {
      setBusyAction(null);
    }
  };

  const runImport = async (strategy: ImportStrategy) => {
    setBusyAction('import');
    try {
      const summary = await importIntoCurrentMode(strategy);
      if (!summary) return; // User canceled picker
      showFeedback(
        'Import complete',
        `${strategy === 'replace' ? 'Replaced' : 'Merged into'} ${
          dataMode === 'demo' ? 'Demo' : 'Real'
        } data:\n\n• ${summary.habitsCount} habits (${summary.habitLogsCount} logs)\n• ${summary.goalsCount} goals (${summary.goalLogsCount} logs)\n• ${summary.moodsCount} moods\n• ${summary.tasksCount} tasks`
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to import Excel backup.';
      showFeedback('Import failed', message);
    } finally {
      setBusyAction(null);
    }
  };

  const handleImportPress = () => {
    if (busyAction) return;
    const modeLabel = dataMode === 'demo' ? 'Demo' : 'Real';

    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') return;
      const shouldReplace = window.confirm(
        `Replace existing ${modeLabel} data?\n\nTip: Export a backup first if you want to keep your current records.`
      );
      if (shouldReplace) {
        void runImport('replace');
      }
      return;
    }

    Alert.alert(
      `Import into ${modeLabel} data`,
      'Replace existing data with the selected Excel backup? Export first if you want to keep a copy.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Merge instead', onPress: () => void runImport('merge') },
        { text: 'Replace data', style: 'destructive', onPress: () => void runImport('replace') },
      ]
    );
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Data mode and backup settings"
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
              <View style={styles.brandHeader}>
                <DaytileLogo variant="horizontal" size={28} />
                <Text style={[styles.subtitle, { color: colors.muted }]}>
                  Data Profile & Backup
                </Text>
              </View>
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
                  styles.outlineButton,
                  { borderColor: colors.goal },
                  pressed && styles.pressed,
                ]}>
                <Ionicons name="refresh-outline" size={16} color={colors.goal} />
                <Text style={[styles.outlineText, { color: colors.goal }]}>
                  {resetDone ? 'Demo data reset!' : 'Reset demo data'}
                </Text>
              </Pressable>
            ) : null}

            {/* Excel Backup Section */}
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <Text style={[styles.sectionLabel, { color: colors.text }]}>
              Excel backup (.xlsx) — {dataMode === 'demo' ? 'Demo' : 'Real'} profile
            </Text>

            <View style={styles.backupRow}>
              <Pressable
                accessibilityRole="button"
                disabled={busyAction !== null}
                onPress={() => void handleExport()}
                style={({ pressed }) => [
                  styles.backupButton,
                  { borderColor: activeAccent, backgroundColor: colors.background },
                  busyAction !== null && styles.disabled,
                  pressed && styles.pressed,
                ]}>
                {busyAction === 'export' ? (
                  <ActivityIndicator size="small" color={activeAccent} />
                ) : (
                  <Ionicons name="download-outline" size={16} color={activeAccent} />
                )}
                <Text style={[styles.outlineText, { color: activeAccent }]}>
                  Export
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                disabled={busyAction !== null}
                onPress={handleImportPress}
                style={({ pressed }) => [
                  styles.backupButton,
                  { borderColor: colors.border, backgroundColor: colors.background },
                  busyAction !== null && styles.disabled,
                  pressed && styles.pressed,
                ]}>
                {busyAction === 'import' ? (
                  <ActivityIndicator size="small" color={colors.text} />
                ) : (
                  <Ionicons name="push-outline" size={16} color={colors.text} />
                )}
                <Text style={[styles.outlineText, { color: colors.text }]}>
                  Import
                </Text>
              </Pressable>
            </View>

            {/* Notifications Test */}
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <Pressable
              accessibilityRole="button"
              disabled={busyAction !== null}
              onPress={() => void handleTestNotification()}
              style={({ pressed }) => [
                styles.outlineButton,
                { borderColor: colors.border, backgroundColor: colors.background },
                busyAction !== null && styles.disabled,
                pressed && styles.pressed,
              ]}>
              {busyAction === 'notify' ? (
                <ActivityIndicator size="small" color={colors.habit} />
              ) : (
                <Ionicons name="notifications-outline" size={16} color={colors.text} />
              )}
              <Text style={[styles.outlineText, { color: colors.text }]}>
                Send test notification
              </Text>
            </Pressable>
            {notifyStatus ? (
              <Text style={[styles.notifyHint, { color: colors.muted }]}>
                {notifyStatus}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              onPress={() => setOpen(false)}
              style={({ pressed }) => [
                styles.doneButton,
                { backgroundColor: activeAccent },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.doneText, { color: onAccentText }]}>Done</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      <ConfirmDialogModal
        visible={permissionModalOpen}
        title="Notifications disabled"
        message="Please enable notifications for daytile in Android App Settings → Notifications so reminders buzz on time."
        confirmLabel="OK"
        cancelLabel="Close"
        destructive={false}
        onConfirm={() => setPermissionModalOpen(false)}
        onCancel={() => setPermissionModalOpen(false)}
      />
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
    gap: Spacing.two + Spacing.half,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  brandHeader: {
    gap: Spacing.half,
  },
  subtitle: {
    ...Typography.caption,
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
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: Spacing.half,
  },
  sectionLabel: {
    ...Typography.caption,
    fontWeight: '700',
  },
  backupRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  backupButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one + Spacing.half,
    borderWidth: 1.25,
    borderRadius: Radius.md,
    paddingVertical: Spacing.two + Spacing.half,
  },
  outlineButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one + Spacing.half,
    borderWidth: 1.25,
    borderRadius: Radius.md,
    paddingVertical: Spacing.two + Spacing.half,
  },
  outlineText: {
    ...Typography.label,
    fontWeight: '600',
  },
  notifyHint: {
    ...Typography.caption,
    textAlign: 'center',
  },
  doneButton: {
    borderRadius: Radius.md,
    paddingVertical: Spacing.two + Spacing.half,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.half,
  },
  doneText: {
    ...Typography.label,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.78,
  },
});
