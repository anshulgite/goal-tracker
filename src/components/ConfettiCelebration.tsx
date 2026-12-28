/**
 * Lightweight, theme-aware confetti + `Yay!` celebration overlay.
 * Built strictly with React Native's built-in `Animated` API (no extra native deps)
 * so it runs smoothly at 60fps in Expo Go, Web, and standalone Android APKs.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Radius, Spacing, Typography } from '@/constants/theme';
import { useThemeColors } from '@/hooks/useThemeColors';

export interface ConfettiCelebrationProps {
  visible: boolean;
  title?: string;
  triggerKey?: number;
  onFinish: () => void;
}

interface ParticleConfig {
  id: number;
  driftX: number;
  peakY: number;
  endY: number;
  rotateDeg: string;
  width: number;
  height: number;
  isCircle: boolean;
  colorIndex: number;
  delayMs: number;
}

const PARTICLE_COUNT = 26;

function createParticles(): ParticleConfig[] {
  const { width, height } = Dimensions.get('window');
  const spread = Math.min(width * 0.48, 220);

  return Array.from({ length: PARTICLE_COUNT }).map((_, i) => {
    const ratio = i / (PARTICLE_COUNT - 1) - 0.5; // -0.5 .. 0.5
    const jitter = ((i * 37) % 100) / 100; // deterministic pseudo-random
    const isCircle = i % 3 === 0;
    return {
      id: i,
      driftX: ratio * spread * 2 + (jitter - 0.5) * 48,
      peakY: -(170 + jitter * 180),
      endY: Math.min(height * 0.45, 360) + jitter * 110,
      rotateDeg: `${Math.round((i % 2 === 0 ? 1 : -1) * (240 + jitter * 360))}deg`,
      width: isCircle ? 8 + (i % 3) * 2 : 7 + (i % 2) * 3,
      height: isCircle ? 8 + (i % 3) * 2 : 12 + (i % 3) * 3,
      isCircle,
      colorIndex: i % 6,
      delayMs: (i % 6) * 70,
    };
  });
}

export function ConfettiCelebration({
  visible,
  title,
  triggerKey = 0,
  onFinish,
}: ConfettiCelebrationProps) {
  const colors = useThemeColors();
  const particles = useMemo(() => createParticles(), []);

  const particleAnims = useRef<Animated.Value[]>(
    particles.map(() => new Animated.Value(0))
  ).current;
  const pillScale = useRef(new Animated.Value(0.6)).current;
  const pillOpacity = useRef(new Animated.Value(0)).current;

  const palette = useMemo(
    () => [
      colors.habit,
      colors.goal,
      colors.mood,
      colors.habitLevels[3],
      colors.goalLevels[3],
      colors.habitLevels[2],
    ],
    [colors]
  );

  useEffect(() => {
    if (!visible) return;

    particleAnims.forEach((anim) => anim.setValue(0));
    pillScale.setValue(0.65);
    pillOpacity.setValue(0);

    const confettiAnimations = particleAnims.map((anim, index) =>
      Animated.sequence([
        Animated.delay(particles[index].delayMs),
        Animated.timing(anim, {
          toValue: 1,
          duration: 3800,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );

    const pillIn = Animated.parallel([
      Animated.spring(pillScale, {
        toValue: 1,
        friction: 7,
        tension: 65,
        useNativeDriver: true,
      }),
      Animated.timing(pillOpacity, {
        toValue: 1,
        duration: 320,
        useNativeDriver: true,
      }),
    ]);

    const pillOut = Animated.timing(pillOpacity, {
      toValue: 0,
      duration: 600,
      delay: 2800,
      useNativeDriver: true,
    });

    const master = Animated.parallel([
      Animated.parallel(confettiAnimations),
      Animated.sequence([pillIn, pillOut]),
    ]);

    master.start(({ finished }) => {
      if (finished) {
        onFinish();
      }
    });

    return () => {
      master.stop();
    };
  }, [visible, triggerKey, onFinish, particleAnims, particles, pillOpacity, pillScale]);

  if (!visible) return null;

  return (
    <Pressable style={styles.overlay} onPress={onFinish} pointerEvents="box-none">
      <View style={styles.emitter} pointerEvents="none">
        {particles.map((particle, index) => {
          const progress = particleAnims[index];
          const translateX = progress.interpolate({
            inputRange: [0, 1],
            outputRange: [0, particle.driftX],
          });
          const translateY = progress.interpolate({
            inputRange: [0, 0.32, 1],
            outputRange: [0, particle.peakY, particle.endY],
          });
          const rotate = progress.interpolate({
            inputRange: [0, 1],
            outputRange: ['0deg', particle.rotateDeg],
          });
          const opacity = progress.interpolate({
            inputRange: [0, 0.8, 1],
            outputRange: [1, 1, 0],
          });

          return (
            <Animated.View
              key={particle.id}
              style={[
                styles.particle,
                {
                  width: particle.width,
                  height: particle.height,
                  borderRadius: particle.isCircle ? Radius.full : 2,
                  backgroundColor: palette[particle.colorIndex],
                  opacity,
                  transform: [{ translateX }, { translateY }, { rotate }],
                },
              ]}
            />
          );
        })}
      </View>

      <Animated.View
        pointerEvents="none"
        style={[
          styles.pill,
          {
            backgroundColor: colors.card,
            borderColor: colors.habit,
            opacity: pillOpacity,
            transform: [{ scale: pillScale }],
          },
        ]}>
        <View style={[styles.iconCircle, { backgroundColor: colors.habit }]}>
          <Ionicons name="checkmark" size={18} color={colors.card} />
        </View>
        <View style={styles.pillText}>
          <Text style={[styles.yayText, { color: colors.text }]}>Yay! Goal completed</Text>
          {title ? (
            <Text style={[styles.goalSubtitle, { color: colors.muted }]} numberOfLines={1}>
              {title}
            </Text>
          ) : null}
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
    elevation: 50,
  },
  emitter: {
    position: 'absolute',
    top: '48%',
    left: '50%',
    width: 1,
    height: 1,
  },
  particle: {
    position: 'absolute',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + Spacing.half,
    borderWidth: 1.5,
    borderRadius: Radius.full,
    paddingVertical: Spacing.two + Spacing.half,
    paddingLeft: Spacing.two + Spacing.half,
    paddingRight: Spacing.four,
    maxWidth: '86%',
  },
  iconCircle: {
    width: 30,
    height: 30,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: {
    flexShrink: 1,
  },
  yayText: {
    ...Typography.label,
    fontWeight: '700',
  },
  goalSubtitle: {
    ...Typography.caption,
  },
});
