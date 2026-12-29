import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '../../theme/ThemeContext';
import { RADIUS } from '../../theme/tokens';
import { Text } from '../Text';
import type { AuthMotion } from './useAuthMotion';

type LayoutProps = {
  motion: AuthMotion;
  onBack: () => void;
  backTestID?: string;
  showLogo?: boolean;
  /** Bayramona (yangi yil) ko'rinish: oltin sarlavha va orqaga tugma fokusi. */
  festive?: boolean;
  /** Sarlavha ustidagi kichik bayramona yorliq. */
  badge?: string;
  title?: string;
  subtitle?: string;
  children: ReactNode;
};

/**
 * Auth ekranlarining umumiy skeleti: klaviaturadan himoya, scroll, orqaga
 * tugmasi, logotip/sarlavha va markazlashgan kontent (mobile — to'liq ekran,
 * keng ekranda — 420px karta).
 */
export function AuthLayout({
  motion,
  onBack,
  backTestID,
  showLogo = false,
  festive = false,
  badge,
  title,
  subtitle,
  children,
}: LayoutProps) {
  const { t } = useTranslation();
  const { colors, glass } = useTheme();
  const insets = useSafeAreaInsets();
  const hasHeader = showLogo || Boolean(title) || Boolean(subtitle);
  const [backFocused, setBackFocused] = useState(false);

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 24,
          paddingHorizontal: 16,
          justifyContent: 'center',
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        overScrollMode="never"
      >
        <Animated.View className="w-full self-center" style={[styles.content, motion.fadeStyle]}>
          <View className="mb-[12px] flex-row items-center">
            <Pressable
              testID={backTestID}
              onPress={onBack}
              onFocus={() => setBackFocused(true)}
              onBlur={() => setBackFocused(false)}
              accessibilityRole="button"
              accessibilityLabel={t('auth.back')}
              hitSlop={8}
              style={[
                styles.iconButton,
                {
                  backgroundColor: glass.bg,
                  borderColor: backFocused ? colors.brand : glass.border,
                },
              ]}
            >
              <Ionicons name="chevron-back" size={22} color={colors.ink} />
            </Pressable>
          </View>

          {hasHeader ? (
            <View className="items-center">
              {showLogo ? (
                <View className="flex-row items-center">
                  <View
                    style={[
                      styles.logoShadow,
                      { backgroundColor: colors.brand, shadowColor: colors.brand },
                    ]}
                  >
                    <LinearGradient
                      colors={[colors.brand, colors.brandDeep]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.logo}
                    >
                      <Ionicons name="fast-food" size={24} color={colors.onBrand} />
                    </LinearGradient>
                  </View>
                  <Text className="ml-[10px] font-bold text-[22px] tracking-[-0.6px] text-ink">
                    ZarFood<Text style={{ color: colors.brand }}>24</Text>
                  </Text>
                </View>
              ) : null}

              {badge ? (
                <View
                  className="mt-[12px] flex-row items-center rounded-pill px-[10px] py-[5px]"
                  style={{
                    backgroundColor: glass.accentBg,
                    borderWidth: 1,
                    borderColor: glass.accentBorder,
                  }}
                >
                  <Ionicons name="sparkles" size={12} color={colors.brandInk} />
                  <Text
                    className="ml-[6px] font-semibold text-[11px] tracking-[0.8px]"
                    style={{ color: colors.brandInk }}
                  >
                    {badge}
                  </Text>
                </View>
              ) : null}

              {title ? (
                <Text
                  className={
                    showLogo
                      ? 'mt-[14px] text-center font-bold text-[28px] tracking-[-0.6px] text-ink'
                      : 'text-center font-bold text-[24px] tracking-[-0.5px] text-ink'
                  }
                  style={festive ? styles.festiveTitle : undefined}
                >
                  {title}
                </Text>
              ) : null}

              {subtitle ? (
                <Text className="mt-[4px] text-center text-[13px] leading-[19px] text-muted">
                  {subtitle}
                </Text>
              ) : null}
            </View>
          ) : null}

          {children}
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

type CardProps = {
  /** Berilsa, xato paytida karta silkinadi. */
  motion?: AuthMotion;
  padded?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** Markazlashgan yumshoq burchakli karta. */
export function AuthCard({ motion, padded = true, style, children }: CardProps) {
  const { glass, resolved } = useTheme();
  const card = (
    <View
      className={padded ? 'overflow-hidden p-[20px]' : 'overflow-hidden'}
      style={[
        styles.card,
        {
          backgroundColor: glass.bgStrong,
          borderColor: glass.border,
          shadowColor: glass.shadowColor,
          shadowOpacity: resolved === 'dark' ? 0.15 : 0.06,
        },
        style,
      ]}
    >
      {children}
    </View>
  );

  if (!motion) return card;
  return <Animated.View style={[styles.cardWrap, motion.shakeStyle]}>{card}</Animated.View>;
}

const styles = StyleSheet.create({
  content: {
    maxWidth: 420,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoShadow: {
    width: 48,
    height: 48,
    borderRadius: 15,
    shadowOpacity: 0.4,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  festiveTitle: {
    color: '#FBE3A1',
    textShadowColor: 'rgba(245, 196, 81, 0.45)',
    textShadowRadius: 14,
    textShadowOffset: { width: 0, height: 0 },
  },
  logo: {
    flex: 1,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardWrap: {
    marginTop: 20,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
});
