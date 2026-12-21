import { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { festive } from '../../theme/festive';
import { seededRandom } from './festiveRandom';

type Flake = {
  left: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  opacity: number;
  color: string;
};

const DEFAULT_COUNT = 14;

function createFlakes(count: number): Flake[] {
  const rand = seededRandom(2027);
  return Array.from({ length: count }, (_, index) => ({
    left: 2 + rand() * 96,
    size: 3 + rand() * 4,
    duration: 11000 + rand() * 9000,
    delay: rand() * 8000,
    drift: 8 + rand() * 16,
    opacity: 0.25 + rand() * 0.45,
    color: index % 7 === 0 ? festive.gold : index % 3 === 0 ? festive.silver : '#FFFFFF',
  }));
}

function Snowflake({ flake, height }: { flake: Flake; height: number }) {
  const progress = useSharedValue(0);
  const sway = useSharedValue(0.5);

  useEffect(() => {
    progress.set(
      withDelay(
        flake.delay,
        withRepeat(
          withTiming(1, { duration: flake.duration, easing: Easing.linear }),
          -1,
          false,
        ),
      ),
    );
    sway.set(
      withDelay(
        flake.delay,
        withRepeat(
          withTiming(1, { duration: flake.duration / 6, easing: Easing.inOut(Easing.sin) }),
          -1,
          true,
        ),
      ),
    );
  }, [flake.delay, flake.duration, progress, sway]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: -24 + progress.value * (height + 48) },
      { translateX: (sway.value - 0.5) * flake.drift * 2 },
    ],
  }));

  return (
    <Animated.View
      style={[
        styles.flake,
        {
          left: `${flake.left}%`,
          width: flake.size,
          height: flake.size,
          borderRadius: flake.size,
          backgroundColor: flake.color,
          opacity: flake.opacity,
        },
        style,
      ]}
    />
  );
}

/**
 * Yumshoq qor yog'ishi — past intensivlikdagi 14 dona qor uchquni.
 * `prefers-reduced-motion` yoqilganda umuman animatsiya qilmaydi.
 */
export function Snowfall({ count = DEFAULT_COUNT }: { count?: number }) {
  const reduceMotion = useReducedMotion();
  const { height } = useWindowDimensions();
  const flakes = useMemo(() => createFlakes(count), [count]);

  if (reduceMotion) return null;

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {flakes.map((flake, index) => (
        <Snowflake key={index} flake={flake} height={height} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flake: {
    position: 'absolute',
    top: 0,
  },
});
