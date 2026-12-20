import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import { GlassContainer } from './GlassContainer';

type Props = {
  onPress?: () => void;
  /** O'qilmagan bildirishnoma borligini bildiruvchi nuqta. */
  hasUnread?: boolean;
};

/**
 * 44px glass doira ichida qo'ng'iroq ikonkasi.
 *
 * Bosilganda qo'ng'iroq chayqaladi. O'qilmagan xabar bo'lsa, yuqori o'ng
 * burchakda gradient nuqta turadi va atrofida yumshoq pulsatsiya halqasi
 * yonib turadi. Nuqta `GlassContainer`dan tashqarida — kesilmaydi.
 */
export function NotificationButton({ onPress, hasUnread = true }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const rotate = useSharedValue(0);
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (!hasUnread) return;
    pulse.value = withRepeat(
      withTiming(1, { duration: 1800, easing: Easing.out(Easing.ease) }),
      -1,
      false,
    );
  }, [hasUnread, pulse]);

  const bellStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotate.value}deg` }],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    opacity: 0.5 * (1 - pulse.value),
    transform: [{ scale: 1 + pulse.value * 1.8 }],
  }));

  return (
    <View style={styles.root}>
      <GlassContainer
        tone="strong"
        radius={RADIUS.pill}
        padding={0}
        style={{ width: 44, height: 44 }}
      >
        <Pressable
          onPress={() => {
            rotate.value = withSequence(
              withTiming(-14, { duration: 70 }),
              withTiming(12, { duration: 90 }),
              withTiming(-8, { duration: 90 }),
              withTiming(6, { duration: 80 }),
              withTiming(0, { duration: 70 }),
            );
            onPress?.();
          }}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={t('home.notifications')}
          className="h-[44px] w-[44px] items-center justify-center"
        >
          <Animated.View style={bellStyle}>
            <Ionicons name="notifications-outline" size={20} color={colors.ink} />
          </Animated.View>
        </Pressable>
      </GlassContainer>
      {hasUnread ? (
        <View pointerEvents="none" style={styles.dotWrap}>
          <Animated.View
            style={[styles.halo, { backgroundColor: colors.brand }, haloStyle]}
          />
          <LinearGradient
            colors={['#FFC266', '#FF7A00', '#E85D00']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.dot, { borderColor: colors.cream, shadowColor: colors.brand }]}
          />
        </View>
      ) : null}
    </View>
  );
}

const DOT = 13;

const styles = StyleSheet.create({
  root: {
    width: 44,
    height: 44,
  },
  dotWrap: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: DOT,
    height: DOT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    width: DOT,
    height: DOT,
    borderRadius: RADIUS.pill,
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: RADIUS.pill,
    borderWidth: 2,
    shadowOpacity: 0.45,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 7,
  },
});
