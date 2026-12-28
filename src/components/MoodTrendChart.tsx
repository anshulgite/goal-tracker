/**
 * Crisp Mood Trend Line Chart rendered with `react-native-svg`.
 * Handles 0 entries (empty state), 1 entry (dot), and 2+ entries (polyline).
 */

import { useMemo, useState } from 'react';
import { type LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/hooks/useThemeColors';
import type { MoodEntry, MoodOption } from '@/types';
import { toIsoDate } from '@/utils/dateUtils';

const MOOD_LEVELS: readonly { value: MoodOption; label: string }[] = [
  { value: 'happy', label: 'Happy' },
  { value: 'blank', label: 'Blank' },
  { value: 'sad', label: 'Sad' },
  { value: 'stressed', label: 'Stressed' },
  { value: 'tired', label: 'Tired' },
];

const MOOD_INDEX: Record<MoodOption, number> = {
  happy: 0,
  blank: 1,
  sad: 2,
  stressed: 3,
  tired: 4,
};

const CHART_HEIGHT = 136;
const VERTICAL_PADDING = 10;

interface ChartPoint {
  x: number;
  y: number;
  day: number;
}

export interface MoodTrendChartProps {
  moods: readonly MoodEntry[];
  year: number;
  monthIndex: number;
  maxDay: number;
  rangeLabel: string;
}

export function MoodTrendChart({
  moods,
  year,
  monthIndex,
  maxDay,
  rangeLabel,
}: MoodTrendChartProps) {
  const colors = useThemeColors();
  const [chartWidth, setChartWidth] = useState<number>(0);

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth > 0 && nextWidth !== chartWidth) {
      setChartWidth(nextWidth);
    }
  };

  const levelYPositions = useMemo(() => {
    const usableHeight = CHART_HEIGHT - VERTICAL_PADDING * 2;
    const step = usableHeight / (MOOD_LEVELS.length - 1);
    return MOOD_LEVELS.map((_, index) => VERTICAL_PADDING + index * step);
  }, []);

  const monthMoodEntries = useMemo(() => {
    const moodByDate = new Map<string, MoodOption>();
    for (const entry of moods) {
      moodByDate.set(entry.date.slice(0, 10), entry.mood);
    }
    const items: { day: number; mood: MoodOption }[] = [];
    for (let day = 1; day <= maxDay; day += 1) {
      const iso = toIsoDate(year, monthIndex, day);
      const mood = moodByDate.get(iso);
      if (mood) items.push({ day, mood });
    }
    return items;
  }, [moods, year, monthIndex, maxDay]);

  const points = useMemo<ChartPoint[]>(() => {
    if (chartWidth <= 0 || monthMoodEntries.length === 0) return [];
    const usableWidth = Math.max(chartWidth - 12, 1);

    return monthMoodEntries.map(({ day, mood }) => {
      const x =
        maxDay <= 1
          ? usableWidth / 2 + 6
          : 6 + ((day - 1) / (maxDay - 1)) * usableWidth;
      const y = levelYPositions[MOOD_INDEX[mood]];
      return { x, y, day };
    });
  }, [chartWidth, maxDay, monthMoodEntries, levelYPositions]);

  const polylinePoints = useMemo(
    () => points.map((pt) => `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`).join(' '),
    [points]
  );

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}>
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: colors.text }]}>Mood</Text>
        <Text style={[styles.rangeLabel, { color: colors.muted }]}>{rangeLabel}</Text>
      </View>

      {monthMoodEntries.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={[styles.emptyText, { color: colors.muted }]}>
            Log your mood on Today to see your trend chart.
          </Text>
        </View>
      ) : (
        <View style={styles.chartBody}>
          <View style={styles.yAxis}>
            {MOOD_LEVELS.map((level) => (
              <Text key={level.value} style={[styles.yLabel, { color: colors.muted }]}>
                {level.label}
              </Text>
            ))}
          </View>

          <View style={styles.svgContainer} onLayout={handleLayout}>
            {chartWidth > 0 ? (
              <Svg width={chartWidth} height={CHART_HEIGHT}>
                {levelYPositions.map((y, index) => (
                  <Line
                    key={`grid-${MOOD_LEVELS[index].value}`}
                    x1={0}
                    y1={y}
                    x2={chartWidth}
                    y2={y}
                    stroke={colors.border}
                    strokeWidth={1}
                    strokeOpacity={0.75}
                  />
                ))}

                {points.length >= 2 ? (
                  <Polyline
                    points={polylinePoints}
                    fill="none"
                    stroke={colors.mood}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ) : null}

                {points.length <= 5
                  ? points.map((pt) => (
                      <Circle
                        key={`pt-${pt.day}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={4.5}
                        fill={colors.mood}
                      />
                    ))
                  : null}
              </Svg>
            ) : null}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two + Spacing.half,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  title: {
    ...Typography.body,
    fontWeight: '700',
  },
  rangeLabel: {
    ...Typography.caption,
  },
  emptyBox: {
    paddingVertical: Spacing.four,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    ...Typography.label,
    fontWeight: '500',
    textAlign: 'center',
  },
  chartBody: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: Spacing.two,
  },
  yAxis: {
    height: CHART_HEIGHT,
    justifyContent: 'space-between',
    paddingVertical: VERTICAL_PADDING - 7,
    width: 56,
  },
  yLabel: {
    ...Typography.caption,
    fontSize: 11,
    lineHeight: 14,
  },
  svgContainer: {
    flex: 1,
    height: CHART_HEIGHT,
  },
});
