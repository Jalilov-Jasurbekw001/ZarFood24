import { useCallback, useEffect } from 'react';
import {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

/**
 * Auth ekranlari uchun umumiy animatsiyalar:
 *  - `fadeStyle` — sahifa yuklanganda yumshoq fade-in + yuqoriga siljish;
 *  - `shakeStyle` + `shake()` — xato bo'lganda kartani qisqa chayqatish.
 */
export type AuthMotion = ReturnType<typeof useAuthMotion>;

export function useAuthMotion() {
  const reduceMotion = useReducedMotion();
  const fade = useSharedValue(0);
  const shakeX = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      fade.set(1);
      return;
    }
    fade.set(withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }));
  }, [fade, reduceMotion]);

  const fadeStyle = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [{ translateY: (1 - fade.value) * 16 }],
  }));

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const shake = useCallback(() => {
    if (reduceMotion) return;
    shakeX.set(
      withSequence(
        withTiming(-8, { duration: 55 }),
        withTiming(7, { duration: 55 }),
        withTiming(-5, { duration: 55 }),
        withTiming(4, { duration: 55 }),
        withTiming(0, { duration: 70 }),
      ),
    );
  }, [shakeX, reduceMotion]);

  return { fadeStyle, shakeStyle, shake };
}
