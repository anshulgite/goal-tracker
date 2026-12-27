/**
 * Cross-platform themed Date Picker modal (works identically on Android, iOS, and Web).
 * Zero extra native dependencies — returns an ISO date string ('YYYY-MM-DD').
 */

import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';
import {
  formatDdmmyyyy,
  getDaysInMonth,
  getMonthShortLabel,
  toIsoDate,
} from '@/utils/dateUtils';

const MONTH_INDICES: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

export interface DatePickerModalProps {
  visible: boolean;
  title: string;
  valueIso: string; // 'YYYY-MM-DD'
  accentColor: string;
  onConfirm: (nextIso: string) => void;
  onClose: () => void;
}

export function DatePickerModal({
  visible,
  title,
  valueIso,
  accentColor,
  onConfirm,
  onClose,
}: DatePickerModalProps) {
  const { colors, isDark } = useAppTheme();
  const onAccentText = isDark ? colors.background : colors.card;

  const baseYear = new Date().getFullYear();
  const years = useMemo(
    () => [baseYear - 1, baseYear, baseYear + 1, baseYear + 2, baseYear + 3],
    [baseYear]
  );

  const [year, setYear] = useState<number>(baseYear);
  const [monthIndex, setMonthIndex] = useState<number>(0);
  const [day, setDay] = useState<number>(1);

  useEffect(() => {
    if (!visible) return;
    const parts = valueIso.slice(0, 10).split('-').map(Number);
    if (parts.length === 3 && !parts.some((n) => Number.isNaN(n))) {
      setYear(parts[0]);
      setMonthIndex(parts[1] - 1);
      setDay(parts[2]);
    }
  }, [visible, valueIso]);

  const maxDay = useMemo(() => getDaysInMonth(year, monthIndex), [year, monthIndex]);
  const safeDay = Math.min(day, maxDay);

  const days = useMemo(() => {
    const arr: number[] = [];
    for (let d = 1; d <= maxDay; d += 1) {
      arr.push(d);
    }
    return arr;
  }, [maxDay]);

  const previewIso = toIsoDate(year, monthIndex, safeDay);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={(event) => event.stopPropagation()}
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
            <Text style={[styles.preview, { color: accentColor }]}>
              {formatDdmmyyyy(previewIso)}
            </Text>
          </View>

          <View style={styles.columns}>
            {/* Day */}
            <View style={styles.column}>
              <Text style={[styles.colLabel, { color: colors.muted }]}>Day</Text>
              <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
                {days.map((d) => {
                  const selected = d === safeDay;
                  return (
                    <Pressable
                      key={`day-${d}`}
                      onPress={() => setDay(d)}
                      style={[styles.item, selected && { backgroundColor: accentColor }]}>
                      <Text
                        style={[
                          styles.itemText,
                          { color: selected ? onAccentText : colors.text },
                          selected && styles.itemSelected,
                        ]}>
                        {String(d).padStart(2, '0')}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Month */}
            <View style={styles.column}>
              <Text style={[styles.colLabel, { color: colors.muted }]}>Month</Text>
              <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
                {MONTH_INDICES.map((m) => {
                  const selected = m === monthIndex;
                  return (
                    <Pressable
                      key={`month-${m}`}
                      onPress={() => setMonthIndex(m)}
                      style={[styles.item, selected && { backgroundColor: accentColor }]}>
                      <Text
                        style={[
                          styles.itemText,
                          { color: selected ? onAccentText : colors.text },
                          selected && styles.itemSelected,
                        ]}>
                        {getMonthShortLabel(m)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Year */}
            <View style={styles.column}>
              <Text style={[styles.colLabel, { color: colors.muted }]}>Year</Text>
              <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
                {years.map((y) => {
                  const selected = y === year;
                  return (
                    <Pressable
                      key={`year-${y}`}
                      onPress={() => setYear(y)}
                      style={[styles.item, selected && { backgroundColor: accentColor }]}>
                      <Text
                        style={[
                          styles.itemText,
                          { color: selected ? onAccentText : colors.text },
                          selected && styles.itemSelected,
                        ]}>
                        {y}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          </View>

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={({ pressed }) => [
                styles.cancelBtn,
                { borderColor: colors.border },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.cancelText, { color: colors.muted }]}>Cancel</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={() => {
                onConfirm(previewIso);
                onClose();
              }}
              style={({ pressed }) => [
                styles.confirmBtn,
                { backgroundColor: accentColor },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.confirmText, { color: onAccentText }]}>Set date</Text>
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...Typography.label,
    fontWeight: '700',
  },
  preview: {
    ...Typography.label,
    fontWeight: '700',
  },
  columns: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  column: {
    flex: 1,
    gap: Spacing.one,
  },
  colLabel: {
    ...Typography.caption,
    textAlign: 'center',
  },
  list: {
    maxHeight: 168,
  },
  item: {
    borderRadius: Radius.sm,
    paddingVertical: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemText: {
    ...Typography.label,
  },
  itemSelected: {
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: Spacing.two + Spacing.half,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    ...Typography.label,
    fontWeight: '600',
  },
  confirmBtn: {
    flex: 1,
    borderRadius: Radius.md,
    paddingVertical: Spacing.two + Spacing.half,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: {
    ...Typography.label,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
