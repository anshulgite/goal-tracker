/**
 * Bottom tab navigator layout matching the finalized shell:
 * Today | Tracker | [ + ] | Stats
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Tabs } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useAppTheme } from '@/context/ThemeContext';

type TabRouteName = 'index' | 'tracker' | 'stats';

interface TabItemConfig {
  routeName: TabRouteName;
  href: '/' | '/tracker' | '/stats';
  label: string;
}

const LEFT_TABS: readonly TabItemConfig[] = [
  { routeName: 'index', href: '/', label: 'Today' },
  { routeName: 'tracker', href: '/tracker', label: 'Tracker' },
];

const RIGHT_TABS: readonly TabItemConfig[] = [
  { routeName: 'stats', href: '/stats', label: 'Stats' },
];

interface CustomTabBarProps {
  activeRouteName: string;
  onNavigate: (href: TabItemConfig['href']) => void;
  onPressAdd: () => void;
}

function CustomTabBar({ activeRouteName, onNavigate, onPressAdd }: CustomTabBarProps) {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const plusIconColor = isDark ? colors.background : colors.card;

  const renderTabButton = (item: TabItemConfig) => {
    const isFocused = activeRouteName === item.routeName;
    return (
      <Pressable
        key={item.routeName}
        accessibilityRole="tab"
        accessibilityState={{ selected: isFocused }}
        onPress={() => onNavigate(item.href)}
        style={({ pressed }) => [styles.tabItem, pressed && styles.pressed]}>
        <Text
          style={[
            styles.tabLabel,
            { color: isFocused ? colors.text : colors.muted },
            isFocused && styles.tabLabelActive,
          ]}>
          {item.label}
        </Text>
      </Pressable>
    );
  };

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, Spacing.two + Spacing.half),
        },
      ]}>
      {LEFT_TABS.map(renderTabButton)}

      <View style={styles.addSlot}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quick add"
          onPress={onPressAdd}
          style={({ pressed }) => [
            styles.addButton,
            { backgroundColor: colors.habit },
            pressed && styles.pressed,
          ]}>
          <Ionicons name="add" size={26} color={plusIconColor} />
        </Pressable>
      </View>

      {RIGHT_TABS.map(renderTabButton)}
    </View>
  );
}

export default function TabsLayout() {
  const { colors } = useAppTheme();

  return (
    <Tabs
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.background,
          borderBottomColor: colors.border,
        },
        headerShadowVisible: false,
        headerTintColor: colors.text,
        sceneStyle: {
          backgroundColor: colors.background,
        },
      }}
      tabBar={({ state }) => {
        const currentRoute = state.routes[state.index]?.name ?? 'index';
        return (
          <CustomTabBar
            activeRouteName={currentRoute}
            onNavigate={(href) => router.navigate(href)}
            onPressAdd={() => router.push('/modal/add')}
          />
        );
      }}>
      <Tabs.Screen name="index" options={{ title: 'Today', headerShown: false }} />
      <Tabs.Screen name="tracker" options={{ title: 'Tracker', headerShown: false }} />
      <Tabs.Screen name="stats" options={{ title: 'Stats', headerShown: false }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: Spacing.two + Spacing.half,
    paddingHorizontal: Spacing.two,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.two,
  },
  tabLabel: {
    ...Typography.label,
    fontWeight: '400',
  },
  tabLabelActive: {
    fontWeight: '700',
  },
  addSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButton: {
    width: 48,
    height: 48,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
});
