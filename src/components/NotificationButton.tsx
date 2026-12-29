import Ionicons from '@expo/vector-icons/Ionicons';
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
import { Text } from './Text';

type Props = {
  count: number;
  onPress?: () => void;
};

/**
 * 44px glass doira ichida qo'ng'iroq ikonkasi.
 *
 * Bosilganda qo'ng'iroq chayqaladi. O'qilmagan xabarlar soni gradient pill
 * badge'da ko'rinadi (savat badge'i bilan bir xil uslub) va atrofida yumshoq
 * pulsatsiya halqasi yonib turadi. Badge `GlassContainer`dan tashqarida —
 * kesilmaydi.
 */
export function NotificationButton({ count, onPress }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const rotate = useSharedValue(0);
  const pulse = useSharedValue(0);

  useEffect(() => {
    if (count <= 0) return;
    pulse.value = withRepeat(
      withTiming(1, { duration: 1800, easing: Easing.out(Easing.ease) }),
      -1,
      false,
    );
  }, [count, pulse]);

  const bellStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotate.value}deg` }],
  }));

  const haloStyle = useAnimatedStyle(() => ({
    opacity: 0.5 * (1 - pulse.value),
    transform: [{ scale: 1 + pulse.value * 1.6 }],
  }));

  const badgeText = count > 99 ? '99+' : String(count);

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
      {count > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.halo, { backgroundColor: colors.brand }, haloStyle]}
        />
      ) : null}
      {count > 0 ? (
        <View
          pointerEvents="none"
          style={[
            styles.badge,
            { borderColor: colors.cream, shadowColor: colors.brand },
          ]}
        >
          <LinearGradient
            colors={['#FFB24D', '#FF7A00', '#E85D00']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.badgeFill}
          >
            <Text
              maxFontSizeMultiplier={1}
              className="font-bold"
              style={[styles.badgeText, badgeText.length > 1 && styles.badgeTextCompact]}
            >
              {badgeText}
            </Text>
          </LinearGradient>
        </View>
      ) : null}
    </View>
  );
}

const BADGE = 21;

const styles = StyleSheet.create({
  root: {
    width: 44,
    height: 44,
  },
  halo: {
    position: 'absolute',
    top: -4,
    right: -4,
    width: BADGE,
    height: BADGE,
    borderRadius: RADIUS.pill,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: BADGE,
    height: BADGE,
    borderRadius: RADIUS.pill,
    borderWidth: 2,
    overflow: 'hidden',
    backgroundColor: '#FF7A00',
    shadowOpacity: 0.45,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 8,
  },
  badgeFill: {
    flex: 1,
    minWidth: 17,
    minHeight: 17,
    paddingHorizontal: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  badgeTextCompact: {
    fontSize: 10,
  },
});
