import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { festive } from '../../theme/festive';
import { useTheme } from '../../theme/ThemeContext';
import { RADIUS } from '../../theme/tokens';
import { Text } from '../Text';
import { ConfettiBurst } from './ConfettiBurst';

type Props = {
  visible: boolean;
  title: string;
  subtitle?: string;
  /** Yangi yil: oltin belgi va kichik konfetti. */
  festive?: boolean;
};

/**
 * Muvaffaqiyatli kirishda silliq o'tish: fon xiralashadi, markazda
 * belgi masshtab bilan chiqadi. Ekran 700ms dan keyin Tabs'ga o'tadi.
 */
export function AuthSuccessOverlay({ visible, title, subtitle, festive: isFestive = false }: Props) {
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
            backgroundColor: isFestive ? 'rgba(11, 19, 46, 0.94)' : colors.surface,
            borderColor: isFestive ? 'rgba(245, 196, 81, 0.38)' : colors.line,
            shadowColor: glass.shadowColor,
          },
        ]}
      >
        <View style={styles.badgeWrap}>
          <ConfettiBurst visible={visible} />
          {isFestive ? (
            <View style={[styles.badge, styles.badgeFestive]}>
              <LinearGradient
                colors={[festive.goldLight, festive.gold, festive.goldDeep]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons name="checkmark" size={34} color={festive.goldInk} />
            </View>
          ) : (
            <Animated.View style={[styles.badge, { backgroundColor: colors.good }]}>
              <Ionicons name="checkmark" size={34} color={colors.white} />
            </Animated.View>
          )}
        </View>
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
  badgeWrap: {
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeFestive: {
    overflow: 'hidden',
  },
});
