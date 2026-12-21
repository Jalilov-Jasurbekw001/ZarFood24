import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { festive } from '../../theme/festive';
import { Text } from '../Text';

type Props = {
  label: string;
  onPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
  testID?: string;
};

const GOLD_GRADIENT = [festive.goldLight, festive.gold, festive.goldDeep] as const;

/**
 * Oltin gradientli asosiy tugma:
 *  - hover/fokus: yumshoq oltin yorqinlik + nozik olov halqasi;
 *  - loading: to'q rangli spinner;
 *  - reduced-motion: yaltirash va siljish animatsiyalari o'chadi.
 */
export function FestiveButton({ label, onPress, loading = false, disabled = false, testID }: Props) {
  const reduceMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const inactive = disabled || loading;
  const active = (hovered || focused) && !inactive;

  const highlight = useSharedValue(0);
  const sweep = useSharedValue(-1);

  useEffect(() => {
    highlight.set(
      reduceMotion
        ? active
          ? 1
          : 0
        : withTiming(active ? 1 : 0, { duration: 180 }),
    );
  }, [active, reduceMotion, highlight]);

  useEffect(() => {
    if (reduceMotion) return;
    sweep.set(
      withRepeat(
        withDelay(500, withTiming(1, { duration: 3800, easing: Easing.inOut(Easing.quad) })),
        -1,
        false,
      ),
    );
  }, [reduceMotion, sweep]);

  const highlightStyle = useAnimatedStyle(() => ({ opacity: highlight.value * 0.3 }));
  const sweepStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(sweep.value, [-1, 1], [-180, 480]) },
      { skewX: '-18deg' },
    ],
  }));

  return (
    <View style={[styles.wrap, inactive && styles.wrapInactive]}>
      <Pressable
        testID={testID}
        onPress={onPress}
        disabled={inactive}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: inactive, busy: loading }}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={({ pressed }) => [
          styles.pressable,
          {
            opacity: inactive ? 0.55 : pressed ? 0.94 : 1,
            transform: [{ scale: pressed && !inactive ? 0.985 : 1 }],
          },
        ]}
      >
        <LinearGradient
          colors={[...GOLD_GRADIENT]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.highlight, highlightStyle]}
        />
        {!reduceMotion ? (
          <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.clip]}>
            <Animated.View style={[styles.sheen, sweepStyle]}>
              <LinearGradient
                colors={['transparent', 'rgba(255, 255, 255, 0.55)', 'transparent']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          </View>
        ) : null}
        <View pointerEvents="none" style={styles.topHighlight} />

        {loading ? (
          <ActivityIndicator size="small" color={festive.goldInk} />
        ) : (
          <Text
            numberOfLines={1}
            className="font-bold text-[16px]"
            style={{ color: festive.goldInk, letterSpacing: 0.2 }}
          >
            {label}
          </Text>
        )}
      </Pressable>

      {focused ? <View pointerEvents="none" style={styles.focusRing} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 16,
    shadowColor: festive.gold,
    shadowOpacity: 0.36,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  wrapInactive: {
    shadowOpacity: 0.12,
    elevation: 2,
  },
  pressable: {
    minHeight: 56,
    paddingHorizontal: 24,
    borderRadius: 16,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.38)',
  },
  highlight: {
    backgroundColor: '#FFF7D6',
  },
  clip: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  sheen: {
    position: 'absolute',
    top: -28,
    bottom: -28,
    width: 84,
  },
  topHighlight: {
    position: 'absolute',
    top: 0,
    left: 14,
    right: 14,
    height: 1,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
  },
  focusRing: {
    position: 'absolute',
    top: -4,
    left: -4,
    right: -4,
    bottom: -4,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#FFF3C4',
  },
});
