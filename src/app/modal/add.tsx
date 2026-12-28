/**
 * Quick Add Modal screen: New Habit & New Goal (Count, Amount, Checklist).
 * Works seamlessly across Android, iOS, and Web in both Light and Dark modes.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ChecklistStepsInput,
  ConfirmDialogModal,
  DatePickerModal,
  DayOfWeekSelector,
  SegmentedToggle,
  type SegmentOption,
} from '@/components';
import { Radius, Spacing, Typography } from '@/constants/theme';
import { useAppData } from '@/context/AppDataContext';
import { useAppTheme } from '@/context/ThemeContext';
import type { GoalStep, GoalType } from '@/types';
import {
  addDaysIsoDate,
  formatDdmmyyyy,
  getDaysBetweenIsoDates,
  getTodayIsoDate,
} from '@/utils/dateUtils';
import { calculateGoalPaceSummary } from '@/utils/progressUtils';

type AddMode = 'habit' | 'goal';
type Meridiem = 'AM' | 'PM';
type DatePickerTarget = 'start' | 'deadline' | null;

const HOURS: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MINUTES: readonly number[] = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

const GOAL_PLACEHOLDERS: Record<GoalType, string> = {
  count: 'Read 9 books',
  amount: 'Run 100 km',
  checklist: 'Ship side project',
};

function formatReminderTime(hour: number, minute: number, meridiem: Meridiem): string {
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return `${hh}:${mm} ${meridiem}`;
}

function parseNumericInput(raw: string): number {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parsed = Number(cleaned);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function parseReminderTime(label?: string): { hour: number; minute: number; meridiem: Meridiem } {
  if (!label) return { hour: 6, minute: 0, meridiem: 'AM' };
  const match = label.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return { hour: 6, minute: 0, meridiem: 'AM' };
  const parsedHour = Number(match[1]);
  const parsedMin = Number(match[2]);
  const parsedMeridiem = match[3].toUpperCase() === 'PM' ? 'PM' : 'AM';
  if (parsedHour < 1 || parsedHour > 12 || parsedMin < 0 || parsedMin > 59) {
    return { hour: 6, minute: 0, meridiem: 'AM' };
  }
  return { hour: parsedHour, minute: parsedMin, meridiem: parsedMeridiem };
}

export default function QuickAddModalScreen() {
  const params = useLocalSearchParams<{ mode?: string; type?: string; id?: string }>();
  const isEditMode = params.mode === 'edit' && Boolean(params.id);
  const lockedType: AddMode | null =
    isEditMode && (params.type === 'habit' || params.type === 'goal') ? params.type : null;
  const editId = isEditMode ? params.id ?? null : null;

  const { colors, isDark, toggleTheme } = useAppTheme();
  const { habits, goals, addHabit, updateHabit, deleteHabit, addGoal, updateGoal, deleteGoal } =
    useAppData();

  const existingHabit = useMemo(
    () => (lockedType === 'habit' && editId ? habits.find((h) => h.id === editId) : undefined),
    [lockedType, editId, habits]
  );

  const existingGoal = useMemo(
    () => (lockedType === 'goal' && editId ? goals.find((g) => g.id === editId) : undefined),
    [lockedType, editId, goals]
  );

  const [mode, setMode] = useState<AddMode>(lockedType ?? 'habit');

  // Shared reminder time state
  const [hour, setHour] = useState<number>(6);
  const [minute, setMinute] = useState<number>(0);
  const [meridiem, setMeridiem] = useState<Meridiem>('AM');
  const [timePickerOpen, setTimePickerOpen] = useState<boolean>(false);

  // Habit state
  const [habitName, setHabitName] = useState<string>('');
  const [repeatDays, setRepeatDays] = useState<number[]>([0, 1, 2, 3, 4]);

  // Goal state
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const [goalName, setGoalName] = useState<string>('');
  const [goalType, setGoalType] = useState<GoalType>('amount');
  const [targetText, setTargetText] = useState<string>('100');
  const [unitText, setUnitText] = useState<string>('km');
  const [doneText, setDoneText] = useState<string>('0');
  const [steps, setSteps] = useState<GoalStep[]>([]);
  const [startDate, setStartDate] = useState<string>(todayIso);
  const [deadline, setDeadline] = useState<string>(() => addDaysIsoDate(todayIso, 30));
  const [whyText, setWhyText] = useState<string>('');
  const [rewardText, setRewardText] = useState<string>('');
  const [datePickerTarget, setDatePickerTarget] = useState<DatePickerTarget>(null);
  const [prefilled, setPrefilled] = useState<boolean>(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState<boolean>(false);

  // Pre-fill fields when opened in edit mode
  useEffect(() => {
    if (!isEditMode || prefilled) return;

    if (lockedType === 'habit' && existingHabit) {
      setMode('habit');
      setHabitName(existingHabit.title);
      setRepeatDays(
        existingHabit.repeatDays && existingHabit.repeatDays.length > 0
          ? [...existingHabit.repeatDays]
          : [0, 1, 2, 3, 4]
      );
      const parsedTime = parseReminderTime(existingHabit.reminderTime);
      setHour(parsedTime.hour);
      setMinute(parsedTime.minute);
      setMeridiem(parsedTime.meridiem);
      setPrefilled(true);
    } else if (lockedType === 'goal' && existingGoal) {
      setMode('goal');
      setGoalName(existingGoal.title);
      const resolvedType = existingGoal.type ?? 'count';
      setGoalType(resolvedType);
      setTargetText(String(existingGoal.targetValue ?? 0));
      setUnitText(existingGoal.unit ?? existingGoal.unitLabel ?? '');
      setDoneText(String(existingGoal.currentValue ?? 0));
      setSteps(existingGoal.steps ? existingGoal.steps.map((s) => ({ ...s })) : []);
      setStartDate(existingGoal.startDate ?? todayIso);
      setDeadline(
        existingGoal.deadline ?? existingGoal.targetDate ?? addDaysIsoDate(todayIso, 30)
      );
      setWhyText(existingGoal.why ?? '');
      setRewardText(existingGoal.reward ?? '');
      const parsedTime = parseReminderTime(existingGoal.reminderTime);
      setHour(parsedTime.hour);
      setMinute(parsedTime.minute);
      setMeridiem(parsedTime.meridiem);
      setPrefilled(true);
    }
  }, [isEditMode, prefilled, lockedType, existingHabit, existingGoal, todayIso]);

  const onAccentText = isDark ? colors.background : colors.card;
  const activeAccentColor = mode === 'habit' ? colors.habit : colors.goal;

  const reminderLabel = useMemo(
    () => formatReminderTime(hour, minute, meridiem),
    [hour, minute, meridiem]
  );

  const modeOptions = useMemo<readonly SegmentOption<AddMode>[]>(
    () => [
      { value: 'habit', label: 'Habit', activeColor: colors.habit },
      { value: 'goal', label: 'Goal', activeColor: colors.goal },
    ],
    [colors.habit, colors.goal]
  );

  const goalTypeOptions = useMemo<readonly SegmentOption<GoalType>[]>(
    () => [
      { value: 'count', label: 'Count', activeColor: colors.goal },
      { value: 'amount', label: 'Amount', activeColor: colors.goal },
      { value: 'checklist', label: 'Checklist', activeColor: colors.goal },
    ],
    [colors.goal]
  );

  const handleToggleDay = (dayIndex: number) => {
    setRepeatDays((prev) => {
      if (prev.includes(dayIndex)) {
        if (prev.length === 1) return prev;
        return prev.filter((day) => day !== dayIndex);
      }
      return [...prev, dayIndex].sort((a, b) => a - b);
    });
  };

  const handleGoalTypeChange = (nextType: GoalType) => {
    setGoalType(nextType);
    if (nextType === 'count' && unitText === 'km') {
      setTargetText('9');
      setUnitText('books');
    } else if (nextType === 'amount' && unitText === 'books') {
      setTargetText('100');
      setUnitText('km');
    }
  };

  const handleAddStep = (title: string) => {
    setSteps((prev) => [
      ...prev,
      { id: `step-${Date.now()}-${prev.length}`, title, isCompleted: false },
    ]);
  };

  const handleRemoveStep = (stepId: string) => {
    setSteps((prev) => prev.filter((step) => step.id !== stepId));
  };

  const handleToggleStep = (stepId: string) => {
    setSteps((prev) =>
      prev.map((step) =>
        step.id === stepId ? { ...step, isCompleted: !step.isCompleted } : step
      )
    );
  };

  const targetValue = useMemo(() => parseNumericInput(targetText), [targetText]);
  const currentValue = useMemo(() => parseNumericInput(doneText), [doneText]);

  const paceSummary = useMemo(
    () =>
      calculateGoalPaceSummary({
        type: goalType,
        targetValue,
        currentValue,
        unit: unitText,
        steps,
        startDate,
        deadline,
      }),
    [goalType, targetValue, currentValue, unitText, steps, startDate, deadline]
  );

  const hasValidDateRange = getDaysBetweenIsoDates(startDate, deadline) >= 0;
  const canSaveHabit = habitName.trim().length > 0;
  const canSaveGoal =
    goalName.trim().length > 0 &&
    hasValidDateRange &&
    (goalType === 'checklist' ? steps.length > 0 : targetValue > 0);

  const handleSaveHabit = () => {
    if (!canSaveHabit) return;
    if (isEditMode && editId) {
      updateHabit(editId, {
        title: habitName,
        repeatDays,
        reminderTime: reminderLabel,
        subtitle: `Reminder ${reminderLabel}`,
      });
    } else {
      addHabit({
        title: habitName,
        repeatDays,
        reminderTime: reminderLabel,
      });
    }
    router.back();
  };

  const handleSaveGoal = () => {
    if (!canSaveGoal) return;
    const isChecklist = goalType === 'checklist';
    const nextPayload = {
      title: goalName,
      type: goalType,
      targetValue: isChecklist ? steps.length : targetValue,
      unit: isChecklist ? 'steps' : unitText,
      currentValue: isChecklist
        ? steps.filter((step) => step.isCompleted).length
        : currentValue,
      steps: isChecklist ? steps : undefined,
      startDate,
      deadline,
      why: whyText,
      reward: rewardText,
      reminderTime: reminderLabel,
    };

    if (isEditMode && editId) {
      updateGoal(editId, nextPayload);
    } else {
      addGoal(nextPayload);
    }
    router.back();
  };

  const handleDeleteCurrent = () => {
    if (!isEditMode || !editId) return;
    setConfirmDeleteOpen(true);
  };

  const executeDeleteCurrent = () => {
    if (!isEditMode || !editId) return;
    if (mode === 'habit') {
      deleteHabit(editId);
      router.back();
    } else {
      deleteGoal(editId);
      router.replace('/');
    }
  };

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* Top Bar */}
          <View style={styles.topBar}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel"
              hitSlop={8}
              onPress={() => router.back()}
              style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}>
              <Text style={[styles.cancelText, { color: colors.muted }]}>Cancel</Text>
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

          {/* Title */}
          <Text style={[styles.title, { color: colors.text }]}>
            {isEditMode
              ? mode === 'habit'
                ? 'Edit habit'
                : 'Edit goal'
              : mode === 'habit'
                ? 'New habit'
                : 'New goal'}
          </Text>

          {/* Habit | Goal Toggle (hidden when editing existing item) */}
          {!isEditMode ? (
            <SegmentedToggle
              options={modeOptions}
              selectedValue={mode}
              onSelect={setMode}
            />
          ) : null}

          {mode === 'habit' ? (
            <View style={styles.form}>
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>Name</Text>
                <TextInput
                  value={habitName}
                  onChangeText={setHabitName}
                  placeholder="Drink water"
                  placeholderTextColor={colors.muted}
                  returnKeyType="done"
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>Repeat on</Text>
                <DayOfWeekSelector
                  selectedDays={repeatDays}
                  onToggleDay={handleToggleDay}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>Reminder</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Reminder time ${reminderLabel}. Tap to change.`}
                  onPress={() => setTimePickerOpen(true)}
                  style={({ pressed }) => [
                    styles.selectorRow,
                    { backgroundColor: colors.card, borderColor: colors.border },
                    pressed && styles.pressed,
                  ]}>
                  <Text style={[styles.selectorText, { color: colors.text }]}>
                    {reminderLabel}
                  </Text>
                  <Ionicons name="time-outline" size={20} color={colors.muted} />
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={styles.form}>
              {/* Goal Name */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>Name</Text>
                <TextInput
                  value={goalName}
                  onChangeText={setGoalName}
                  placeholder={GOAL_PLACEHOLDERS[goalType]}
                  placeholderTextColor={colors.muted}
                  returnKeyType="next"
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />
              </View>

              {/* Goal Type Segmented Control */}
              <SegmentedToggle
                options={goalTypeOptions}
                selectedValue={goalType}
                onSelect={handleGoalTypeChange}
                compact
              />

              {/* Conditional Tracking Section */}
              {goalType === 'checklist' ? (
                <ChecklistStepsInput
                  steps={steps}
                  onAddStep={handleAddStep}
                  onRemoveStep={handleRemoveStep}
                  onToggleStep={handleToggleStep}
                />
              ) : (
                <View style={styles.threeColRow}>
                  <View style={styles.colField}>
                    <Text style={[styles.fieldLabel, { color: colors.text }]}>Target</Text>
                    <TextInput
                      value={targetText}
                      onChangeText={setTargetText}
                      keyboardType="decimal-pad"
                      placeholder="100"
                      placeholderTextColor={colors.muted}
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: colors.card,
                          borderColor: colors.border,
                          color: colors.text,
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.colField}>
                    <Text style={[styles.fieldLabel, { color: colors.text }]}>Unit</Text>
                    <TextInput
                      value={unitText}
                      onChangeText={setUnitText}
                      placeholder={goalType === 'count' ? 'books' : 'km'}
                      placeholderTextColor={colors.muted}
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: colors.card,
                          borderColor: colors.border,
                          color: colors.text,
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.colField}>
                    <Text style={[styles.fieldLabel, { color: colors.text }]}>
                      Done already
                    </Text>
                    <TextInput
                      value={doneText}
                      onChangeText={setDoneText}
                      keyboardType="decimal-pad"
                      placeholder="0"
                      placeholderTextColor={colors.muted}
                      style={[
                        styles.textInput,
                        {
                          backgroundColor: colors.card,
                          borderColor: colors.border,
                          color: colors.text,
                        },
                      ]}
                    />
                  </View>
                </View>
              )}

              {/* Shared Date Row */}
              <View style={styles.twoColRow}>
                <View style={styles.colField}>
                  <Text style={[styles.fieldLabel, { color: colors.text }]}>
                    Start date
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Start date ${formatDdmmyyyy(startDate)}`}
                    onPress={() => setDatePickerTarget('start')}
                    style={({ pressed }) => [
                      styles.selectorRow,
                      { backgroundColor: colors.card, borderColor: colors.border },
                      pressed && styles.pressed,
                    ]}>
                    <Text style={[styles.selectorText, { color: colors.text }]}>
                      {formatDdmmyyyy(startDate)}
                    </Text>
                    <Ionicons name="calendar-outline" size={18} color={colors.muted} />
                  </Pressable>
                </View>

                <View style={styles.colField}>
                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Deadline</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Deadline ${formatDdmmyyyy(deadline)}`}
                    onPress={() => setDatePickerTarget('deadline')}
                    style={({ pressed }) => [
                      styles.selectorRow,
                      { backgroundColor: colors.card, borderColor: colors.border },
                      pressed && styles.pressed,
                    ]}>
                    <Text style={[styles.selectorText, { color: colors.text }]}>
                      {formatDdmmyyyy(deadline)}
                    </Text>
                    <Ionicons name="calendar-outline" size={18} color={colors.muted} />
                  </Pressable>
                </View>
              </View>

              {/* Why I want this */}
              <View style={styles.fieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>
                  Why I want this
                </Text>
                <TextInput
                  value={whyText}
                  onChangeText={setWhyText}
                  placeholder="To feel fit again"
                  placeholderTextColor={colors.muted}
                  style={[
                    styles.textInput,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />
              </View>

              {/* Reward + Reminder Row */}
              <View style={styles.twoColRow}>
                <View style={styles.colField}>
                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Reward</Text>
                  <TextInput
                    value={rewardText}
                    onChangeText={setRewardText}
                    placeholder="New shoes"
                    placeholderTextColor={colors.muted}
                    style={[
                      styles.textInput,
                      {
                        backgroundColor: colors.card,
                        borderColor: colors.border,
                        color: colors.text,
                      },
                    ]}
                  />
                </View>

                <View style={styles.colField}>
                  <Text style={[styles.fieldLabel, { color: colors.text }]}>Reminder</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Reminder time ${reminderLabel}`}
                    onPress={() => setTimePickerOpen(true)}
                    style={({ pressed }) => [
                      styles.selectorRow,
                      { backgroundColor: colors.card, borderColor: colors.border },
                      pressed && styles.pressed,
                    ]}>
                    <Text style={[styles.selectorText, { color: colors.text }]}>
                      {reminderLabel}
                    </Text>
                    <Ionicons name="time-outline" size={18} color={colors.muted} />
                  </Pressable>
                </View>
              </View>

              {/* Live Pace Insight Pill */}
              <View
                style={[
                  styles.pacePill,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}>
                <Text style={[styles.paceText, { color: colors.goal }]}>{paceSummary}</Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Sticky Bottom Save Button */}
        <View style={styles.footer}>
          {mode === 'habit' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !canSaveHabit }}
              disabled={!canSaveHabit}
              onPress={handleSaveHabit}
              style={({ pressed }) => [
                styles.saveButton,
                { backgroundColor: colors.habit },
                !canSaveHabit && styles.saveButtonDisabled,
                pressed && canSaveHabit && styles.pressed,
              ]}>
              <Text style={[styles.saveButtonText, { color: onAccentText }]}>
                {isEditMode ? 'Save changes' : 'Save habit'}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !canSaveGoal }}
              disabled={!canSaveGoal}
              onPress={handleSaveGoal}
              style={({ pressed }) => [
                styles.saveButton,
                { backgroundColor: colors.goal },
                !canSaveGoal && styles.saveButtonDisabled,
                pressed && canSaveGoal && styles.pressed,
              ]}>
              <Text style={[styles.saveButtonText, { color: onAccentText }]}>
                {isEditMode ? 'Save changes' : 'Save goal'}
              </Text>
            </Pressable>
          )}

          {isEditMode ? (
            <Pressable
              accessibilityRole="button"
              onPress={handleDeleteCurrent}
              style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
              <Text style={[styles.deleteButtonText, { color: colors.danger }]}>
                {mode === 'habit' ? 'Delete habit' : 'Delete goal'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </KeyboardAvoidingView>

      {/* Cross-Platform Date Picker Modal */}
      <ConfirmDialogModal
        visible={confirmDeleteOpen}
        title={`Delete "${mode === 'habit' ? habitName : goalName}"?`}
        message={
          mode === 'habit'
            ? 'This will also remove all completion history for this habit.'
            : 'This will also remove all logged progress for this goal.'
        }
        confirmLabel="Delete"
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={executeDeleteCurrent}
      />

      <DatePickerModal
        visible={datePickerTarget !== null}
        title={datePickerTarget === 'start' ? 'Select start date' : 'Select deadline'}
        valueIso={datePickerTarget === 'start' ? startDate : deadline}
        accentColor={colors.goal}
        onConfirm={(nextIso) => {
          if (datePickerTarget === 'start') {
            setStartDate(nextIso);
          } else if (datePickerTarget === 'deadline') {
            setDeadline(nextIso);
          }
        }}
        onClose={() => setDatePickerTarget(null)}
      />

      {/* Cross-Platform Reminder Time Picker Modal */}
      <Modal
        visible={timePickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setTimePickerOpen(false)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setTimePickerOpen(false)}>
          <Pressable
            onPress={(event) => event.stopPropagation()}
            style={[
              styles.pickerCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}>
            <View style={styles.pickerHeader}>
              <Text style={[styles.pickerTitle, { color: colors.text }]}>
                Select reminder time
              </Text>
              <Text style={[styles.pickerPreview, { color: activeAccentColor }]}>
                {reminderLabel}
              </Text>
            </View>

            <View style={styles.pickerColumns}>
              <View style={styles.pickerColumn}>
                <Text style={[styles.pickerColLabel, { color: colors.muted }]}>Hour</Text>
                <ScrollView style={styles.pickerList} showsVerticalScrollIndicator={false}>
                  {HOURS.map((value) => {
                    const selected = value === hour;
                    return (
                      <Pressable
                        key={`h-${value}`}
                        onPress={() => setHour(value)}
                        style={[
                          styles.pickerItem,
                          selected && { backgroundColor: activeAccentColor },
                        ]}>
                        <Text
                          style={[
                            styles.pickerItemText,
                            { color: selected ? onAccentText : colors.text },
                            selected && styles.pickerItemSelected,
                          ]}>
                          {String(value).padStart(2, '0')}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.pickerColumn}>
                <Text style={[styles.pickerColLabel, { color: colors.muted }]}>Min</Text>
                <ScrollView style={styles.pickerList} showsVerticalScrollIndicator={false}>
                  {MINUTES.map((value) => {
                    const selected = value === minute;
                    return (
                      <Pressable
                        key={`m-${value}`}
                        onPress={() => setMinute(value)}
                        style={[
                          styles.pickerItem,
                          selected && { backgroundColor: activeAccentColor },
                        ]}>
                        <Text
                          style={[
                            styles.pickerItemText,
                            { color: selected ? onAccentText : colors.text },
                            selected && styles.pickerItemSelected,
                          ]}>
                          {String(value).padStart(2, '0')}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <View style={styles.pickerColumn}>
                <Text style={[styles.pickerColLabel, { color: colors.muted }]}>Period</Text>
                <View style={styles.periodList}>
                  {(['AM', 'PM'] as const).map((period) => {
                    const selected = period === meridiem;
                    return (
                      <Pressable
                        key={period}
                        onPress={() => setMeridiem(period)}
                        style={[
                          styles.pickerItem,
                          selected && { backgroundColor: activeAccentColor },
                        ]}>
                        <Text
                          style={[
                            styles.pickerItemText,
                            { color: selected ? onAccentText : colors.text },
                            selected && styles.pickerItemSelected,
                          ]}>
                          {period}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => setTimePickerOpen(false)}
              style={({ pressed }) => [
                styles.pickerDoneButton,
                { backgroundColor: activeAccentColor },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.saveButtonText, { color: onAccentText }]}>Done</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
    gap: Spacing.three,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cancelButton: {
    paddingVertical: Spacing.two,
    paddingRight: Spacing.three,
  },
  cancelText: {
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
  title: {
    ...Typography.title,
    marginTop: -Spacing.two,
  },
  form: {
    gap: Spacing.three,
  },
  fieldGroup: {
    gap: Spacing.two,
  },
  fieldLabel: {
    ...Typography.label,
    fontWeight: '700',
  },
  threeColRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: Spacing.two + Spacing.half,
  },
  colField: {
    flex: 1,
    gap: Spacing.two,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + Spacing.half,
    ...Typography.body,
  },
  selectorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + Spacing.half + Spacing.half,
    gap: Spacing.one,
  },
  selectorText: {
    ...Typography.label,
    fontWeight: '500',
  },
  pacePill: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + Spacing.half,
  },
  paceText: {
    ...Typography.label,
    fontWeight: '600',
  },
  footer: {
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.three,
  },
  saveButton: {
    borderRadius: Radius.lg,
    paddingVertical: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.45,
  },
  saveButtonText: {
    ...Typography.body,
    fontWeight: '700',
  },
  deleteButton: {
    paddingVertical: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.one,
  },
  deleteButtonText: {
    ...Typography.label,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  pickerCard: {
    width: '100%',
    maxWidth: 360,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerTitle: {
    ...Typography.label,
    fontWeight: '700',
  },
  pickerPreview: {
    ...Typography.label,
    fontWeight: '700',
  },
  pickerColumns: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  pickerColumn: {
    flex: 1,
    gap: Spacing.one,
  },
  pickerColLabel: {
    ...Typography.caption,
    textAlign: 'center',
  },
  pickerList: {
    maxHeight: 168,
  },
  periodList: {
    gap: Spacing.one,
  },
  pickerItem: {
    borderRadius: Radius.sm,
    paddingVertical: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerItemText: {
    ...Typography.label,
  },
  pickerItemSelected: {
    fontWeight: '700',
  },
  pickerDoneButton: {
    borderRadius: Radius.md,
    paddingVertical: Spacing.two + Spacing.half,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.78,
  },
});
