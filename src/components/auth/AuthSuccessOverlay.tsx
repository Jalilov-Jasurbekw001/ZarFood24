import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Keyboard, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '../../theme/ThemeContext';
import { RADIUS } from '../../theme/tokens';
import { Text } from '../Text';

type Props = {
  visible: boolean;
  title: string;
  subtitle?: string;
};

/**
 * Muvaffaqiyatli kirishda silliq o'tish: fon xiralashadi, markazda
 * belgi masshtab bilan chiqadi. Ekran 700ms dan keyin Tabs'ga o'tadi.
 */
export function AuthSuccessOverlay({ visible, title, subtitle }: Props) {
  const { colors, glass } = useTheme();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      // Klaviatura overlay ortida qolib ketmasin (native).
      Keyboard.dismiss();
      progress.value = 0;
      progress.value = withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) });
    }
  }, [visible, progress]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: progress.value }));
  const cardStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.92 + progress.value * 0.08 }, { translateY: (1 - progress.value) * 12 }],
  }));

  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents="auto"
      accessibilityViewIsModal
      accessibilityLiveRegion="assertive"
      style={[StyleSheet.absoluteFill, styles.root]}
    >
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: glass.scrim }, backdropStyle]}
      />
      <Animated.View
        style={[
          styles.card,
          cardStyle,
          {
            backgroundColor: colors.surface,
            borderColor: colors.line,
            shadowColor: glass.shadowColor,
          },
        ]}
      >
        <Animated.View
          style={[styles.badge, { backgroundColor: colors.good }]}
        >
          <Ionicons name="checkmark" size={34} color={colors.white} />
        </Animated.View>
        <Text className="mt-[14px] text-center font-bold text-[19px] text-ink">
          {title}
        </Text>
        {subtitle ? (
          <Text className="mt-[6px] text-center text-[13px] leading-[19px] text-muted">
            {subtitle}
          </Text>
        ) : null}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 300,
    alignItems: 'center',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingVertical: 26,
    shadowOpacity: 0.25,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 14,
  },
  badge: {
    width: 68,
    height: 68,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
