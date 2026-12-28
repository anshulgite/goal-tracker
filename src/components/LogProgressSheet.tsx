/**
 * Log Progress bottom-sheet modal overlaid on Goal Detail.
 * Reuses DatePickerModal and updates AppDataContext immediately on Save.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DatePickerModal } from '@/components/DatePickerModal';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import type { Goal } from '@/types';
import { formatDdmmyyyy, getTodayIsoDate } from '@/utils/dateUtils';
import {
  getGoalCardPercent,
  getGoalLogPresets,
  getGoalLogPrompt,
} from '@/utils/progressUtils';

export interface LogProgressSheetProps {
  visible: boolean;
  goal: Goal;
  onClose: () => void;
  onSave: (amount: number, dateIso: string) => void;
}

export function LogProgressSheet({
  visible,
  goal,
  onClose,
  onSave,
}: LogProgressSheetProps) {
  const { colors, isDark, toggleTheme } = useAppTheme();
  const onAccentText = isDark ? colors.background : colors.card;

  const presets = useMemo(() => getGoalLogPresets(goal), [goal]);
  const unit = (goal.unit ?? goal.unitLabel ?? '').trim();
  const currentValue = goal.currentValue ?? 0;
  const targetValue = goal.targetValue ?? 0;
  const percent = getGoalCardPercent(goal);
  const promptTitle = getGoalLogPrompt(goal);

  const [amount, setAmount] = useState<number>(presets[1]);
  const [dateIso, setDateIso] = useState<string>(() => getTodayIsoDate());
  const [datePickerOpen, setDatePickerOpen] = useState<boolean>(false);

  useEffect(() => {
    if (visible) {
      setAmount(presets[1]);
      setDateIso(getTodayIsoDate());
      setDatePickerOpen(false);
    }
  }, [visible, presets]);

  const handleDecrement = () => {
    setAmount((prev) => Math.max(1, prev - 1));
  };

  const handleIncrement = () => {
    setAmount((prev) => prev + 1);
  };

  const handleSave = () => {
    if (amount <= 0) return;
    onSave(amount, dateIso);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="slide"
      onRequestClose={onClose}>
      <SafeAreaView
        edges={['top', 'bottom']}
        style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <KeyboardAvoidingView
          style={styles.safeArea}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={styles.topArea}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.topBar}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={8}
                onPress={onClose}
                style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}>
                <Ionicons name="chevron-back" size={16} color={colors.muted} />
                <Text style={[styles.closeText, { color: colors.muted }]}>Close</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                hitSlop={8}
                onPress={toggleTheme}
                style={({ pressed }) => [
                  styles.themeButton,
                  { backgroundColor: colors.card, borderColor: colors.border },
                  pressed && styles.pressed,
                ]}>
                <Ionicons
                  name={isDark ? 'sunny-outline' : 'moon-outline'}
                  size={20}
                  color={colors.text}
                />
              </Pressable>
            </View>

            <Text style={[styles.goalTitle, { color: colors.text }]} numberOfLines={2}>
              {goal.title}
            </Text>
            <Text style={[styles.goalProgressText, { color: colors.muted }]}>
              {currentValue} of {targetValue} {unit}
            </Text>

            <View style={[styles.track, { backgroundColor: colors.goalLevels[0] }]}>
              <View
                style={[
                  styles.fill,
                  { backgroundColor: colors.goal, width: `${percent}%` },
                ]}
              />
            </View>
          </ScrollView>

        {/* Bottom Sheet */}
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}>
          <Text style={[styles.prompt, { color: colors.text }]}>{promptTitle}</Text>

          {/* Stepper Row */}
          <View style={styles.stepperRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Decrease amount"
              onPress={handleDecrement}
              style={({ pressed }) => [
                styles.stepBtn,
                { backgroundColor: colors.card, borderColor: colors.border },
                pressed && styles.pressed,
              ]}>
              <Ionicons name="remove" size={22} color={colors.text} />
            </Pressable>

            <View style={styles.valueDisplay}>
              <Text style={[styles.valueNumber, { color: colors.text }]}>{amount}</Text>
              {unit ? (
                <Text style={[styles.valueUnit, { color: colors.muted }]}>{unit}</Text>
              ) : null}
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Increase amount"
              onPress={handleIncrement}
              style={({ pressed }) => [
                styles.stepBtn,
                { backgroundColor: colors.card, borderColor: colors.border },
                pressed && styles.pressed,
              ]}>
              <Ionicons name="add" size={22} color={colors.text} />
            </Pressable>
          </View>

          {/* 3-Column Quick Preset Pills */}
          <View style={styles.presetsRow}>
            {presets.map((preset) => {
              const isSelected = amount === preset;
              return (
                <Pressable
                  key={`preset-${preset}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => setAmount(preset)}
                  style={({ pressed }) => [
                    styles.presetPill,
                    {
                      borderColor: colors.goal,
                      backgroundColor: isSelected ? colors.goal : 'transparent',
                    },
                    pressed && styles.pressed,
                  ]}>
                  <Text
                    style={[
                      styles.presetText,
                      { color: isSelected ? onAccentText : colors.goal },
                      isSelected && styles.presetTextSelected,
                    ]}>
                    {unit ? `${preset} ${unit}` : String(preset)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Date Selector */}
          <View style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { color: colors.text }]}>Date</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Log date ${formatDdmmyyyy(dateIso)}`}
              onPress={() => setDatePickerOpen(true)}
              style={({ pressed }) => [
                styles.dateRow,
                { backgroundColor: colors.background, borderColor: colors.border },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.dateText, { color: colors.text }]}>
                {formatDdmmyyyy(dateIso)}
              </Text>
              <Ionicons name="calendar-outline" size={18} color={colors.muted} />
            </Pressable>
          </View>

          {/* Save Button */}
          <Pressable
            accessibilityRole="button"
            onPress={handleSave}
            style={({ pressed }) => [
              styles.saveButton,
              { backgroundColor: colors.goal },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.saveText, { color: onAccentText }]}>Save</Text>
          </Pressable>
        </View>
        </KeyboardAvoidingView>

        <DatePickerModal
          visible={datePickerOpen}
          title="Select log date"
          valueIso={dateIso}
          accentColor={colors.goal}
          onConfirm={setDateIso}
          onClose={() => setDatePickerOpen(false)}
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topArea: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    gap: Spacing.two,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.two,
    paddingRight: Spacing.three,
  },
  closeText: {
    ...Typography.body,
  },
  themeButton: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalTitle: {
    ...Typography.title,
    marginTop: Spacing.one,
  },
  goalProgressText: {
    ...Typography.caption,
  },
  track: {
    height: Spacing.two,
    borderRadius: Radius.full,
    overflow: 'hidden',
    marginTop: Spacing.one,
  },
  fill: {
    height: '100%',
    borderRadius: Radius.full,
  },
  sheet: {
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.four,
    gap: Spacing.three,
  },
  prompt: {
    ...Typography.body,
    fontWeight: '700',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.one,
  },
  stepBtn: {
    width: 48,
    height: 48,
    borderWidth: 1,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueDisplay: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.one + Spacing.half,
  },
  valueNumber: {
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '700',
  },
  valueUnit: {
    ...Typography.label,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  presetPill: {
    flex: 1,
    borderWidth: 1.25,
    borderRadius: Radius.md,
    paddingVertical: Spacing.two + Spacing.half,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetText: {
    ...Typography.label,
    fontWeight: '600',
  },
  presetTextSelected: {
    fontWeight: '700',
  },
  fieldGroup: {
    gap: Spacing.two,
  },
  fieldLabel: {
    ...Typography.label,
    fontWeight: '700',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
  },
  dateText: {
    ...Typography.label,
    fontWeight: '500',
  },
  saveButton: {
    borderRadius: Radius.lg,
    paddingVertical: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.one,
  },
  saveText: {
    ...Typography.body,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
