import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Text } from './Text';

import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import { GlassContainer } from './GlassContainer';
import { HeaderActionButton } from './HeaderActionButton';

type Props = {
  count: number;
  onPress: () => void;
  /** Rasm/cover ustida ishlatilganda qorong'i fon + oq ikonka. */
  inverted?: boolean;
};

/**
 * 44px glass doira + savat soni badge'i.
 *
 * Badge `GlassContainer`dan tashqarida (birodar View ichida) turadi, shuning
 * uchun doiraning `overflow: hidden` kesilishidan xoli va burchakka chiqib
 * turadi. Son o'zgarganda badge "pop" animatsiya bilan kattalashadi.
 */
export function CartButton({ count, onPress, inverted = false }: Props) {
  const { t } = useTranslation();
  if (inverted) {
    return <CoverCartButton count={count} onPress={onPress} inverted />;
  }
  return (
    <HeaderActionButton
      kind="cart"
      count={count}
      label={t('home.openCart')}
      onPress={onPress}
    />
  );
}

// Keep the existing cart treatment on the restaurant cover unchanged.
function CoverCartButton({ count, onPress, inverted = true }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const badgeScale = useSharedValue(1);

  useEffect(() => {
    if (count <= 0) return;
    badgeScale.value = 0.5;
    badgeScale.value = withSpring(1, { damping: 12, stiffness: 280, mass: 0.6 });
  }, [count, badgeScale]);

  const badgeAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: badgeScale.value }],
  }));

  const badgeText = count > 99 ? '99+' : String(count);

  return (
    <View style={styles.root}>
      <GlassContainer
        tone="strong"
        appearance={inverted ? 'dark' : 'theme'}
        radius={RADIUS.pill}
        padding={0}
        tint={inverted ? 'rgba(8, 12, 24, 0.5)' : undefined}
        style={{ width: 44, height: 44 }}
      >
        <Pressable
          onPress={onPress}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={t('home.openCart')}
          className="relative h-[44px] w-[44px] items-center justify-center"
        >
          <Ionicons
            name="cart-outline"
            size={20}
            color={inverted ? colors.white : colors.ink}
          />
        </Pressable>
      </GlassContainer>
      {count > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.badge,
            {
              borderColor: inverted ? 'rgba(8, 12, 24, 0.9)' : colors.cream,
              shadowColor: colors.brand,
            },
            badgeAnimatedStyle,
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
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: 44,
    height: 44,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 21,
    height: 21,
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
