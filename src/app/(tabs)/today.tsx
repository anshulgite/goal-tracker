/**
 * Today / Schedule screen placeholder.
 * Will display daily tasks and time-bound meetings.
 */

import { StyleSheet, Text, View } from 'react-native';

import { Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/hooks/useThemeColors';

export default function TodayScreen() {
  const colors = useThemeColors();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Today</Text>
      <Text style={[styles.subtitle, { color: colors.muted }]}>
        Placeholder — today&apos;s tasks and meetings will live here.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.two,
  },
  title: {
    ...Typography.title,
  },
  subtitle: {
    ...Typography.body,
    textAlign: 'center',
  },
});
