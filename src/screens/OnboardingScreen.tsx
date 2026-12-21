import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '../components/Text';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlassContainer } from '../components/GlassContainer';
import { light } from '../lib/haptics';
import type { RootStackParamList } from '../navigation/types';
import { useOnboardingStore } from '../store/onboarding';
import { RADIUS, darkTokens as dark } from '../theme/tokens';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

const ART = require('../../assets/splash-food.jpg');
/** splash-food.jpg o'lchami: 880 × 1184 — ramka ham shu nisbatda. */
const ART_RATIO = 1184 / 880;

/**
 * Splash / Onboarding.
 *
 * Dizayn bo'yicha bu ekran har doim qorong'i (dark mesh), theme light bo'lsa ham.
 * Shuning uchun ranglar `darkTokens` dan, glass esa `appearance="dark"` bilan olinadi.
 */
export function OnboardingScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { width, height } = useWindowDimensions();
  // Rasm o'z nisbatini saqlaydi: ramka balandligi cheklanadi, kengligi shundan
  // hisoblanadi. Shu bilan qora hoshiya va kesilish bo'lmaydi.
  // Past ekranlarda (masalan 568px) rasm biroz kichikroq — hamma narsa scrollsiz sig'adi.
  const artHeight = Math.min(
    Math.round(height * (height < 620 ? 0.4 : 0.44)),
    Math.round((width - 64) * ART_RATIO),
  );
  const artWidth = Math.round(artHeight / ART_RATIO);

  /** "Boshlash" — mehmon sifatida ilovaning asosiy qismiga (Tabs) o'tadi. */
  const enterApp = () => {
    light();
    // Keyingi ochilishda to'g'ridan-to'g'ri Asosiy ekran chiqadi.
    useOnboardingStore.getState().complete();
    navigation.replace('Tabs');
  };

  /** "Kirish" — login ekraniga o'tadi (muvaffaqiyatli kirishda u Tabs'ga o'tadi). */
  const openLogin = () => {
    light();
    navigation.navigate('Login');
  };

  return (
    <View className="flex-1" style={{ backgroundColor: dark.cream }}>
      {/* Ekran har doim qorong'i — status bar ikonkalari oq bo'lishi kerak. */}
      <StatusBar style="light" />
      <LinearGradient
        colors={['#0F172A', '#070B16', '#0B1220']}
        locations={[0, 0.42, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <View pointerEvents="none" style={styles.layer}>
        <LinearGradient
          colors={['rgba(255, 122, 0, 0.42)', 'rgba(255, 122, 0, 0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.glow, { top: 40, left: -80, width: 280, height: 280 }]}
        />
        <LinearGradient
          colors={['rgba(126, 58, 242, 0.5)', 'rgba(126, 58, 242, 0)']}
          start={{ x: 1, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[styles.glow, { top: 200, right: -90, width: 260, height: 260 }]}
        />
        <LinearGradient
          colors={['rgba(255, 122, 0, 0.3)', 'rgba(255, 122, 0, 0)']}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
          style={[styles.glow, { bottom: -110, left: 40, width: 240, height: 240 }]}
        />
      </View>

      <SafeAreaView edges={['top', 'bottom']} className="flex-1">
        {/* Kichik ekran yoki katta shriftda kontent kesilmasin — scroll imkoni. */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          bounces={false}
          contentContainerStyle={{ flexGrow: 1 }}
        >
        <View className="items-center pt-[8px]">
          <View style={styles.badge}>
            <Text numberOfLines={1} style={styles.badgeText}>
              {t('onboarding.badge')}
            </Text>
          </View>
        </View>

        <View className="flex-1 items-center justify-center py-[16px]">
          {/* Rasm o'zining qora foni bilan keladi — uni yumaloq ramka ichiga
              olib, pastdan fon rangiga singdirib yuboramiz. */}
          <View style={[styles.artFrameShadow, { width: artWidth, height: artHeight }]}>
            <View style={styles.artFrame}>
              <Image
                source={ART}
                resizeMode="contain"
                accessibilityIgnoresInvertColors
                style={{ width: '100%', height: '100%' }}
              />
              <LinearGradient
                colors={['rgba(15, 23, 42, 0)', 'rgba(15, 23, 42, 0)', 'rgba(15, 23, 42, 0.9)']}
                locations={[0, 0.82, 1]}
                style={StyleSheet.absoluteFill}
                pointerEvents="none"
              />
              <View pointerEvents="none" style={styles.artBorder} />
            </View>
          </View>
        </View>

        <View className="px-[16px] pb-[8px]">
          <GlassContainer appearance="dark" radius={RADIUS.lg} padding={24} shadow>
            <View className="items-center">
              <Text style={styles.wordmark}>
                {t('onboarding.wordmark')}
                <Text style={{ color: dark.brand }}>{t('onboarding.wordmarkAccent')}</Text>
              </Text>

              <Text className="mt-[8px] text-center" style={styles.tagline}>
                {t('onboarding.tagline')}
              </Text>

              <View style={styles.ctaShadow}>
                <Pressable
                  onPress={enterApp}
                  accessibilityRole="button"
                  accessibilityLabel={t('onboarding.getStarted')}
                  style={({ pressed }) => [styles.cta, { opacity: pressed ? 0.9 : 1 }]}
                >
                  <LinearGradient
                    colors={[dark.brand, dark.brandDeep]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <View pointerEvents="none" style={styles.ctaHighlight} />
                  <Text numberOfLines={1} className="font-semibold text-[16px]" style={{ color: dark.onBrand }}>
                    {t('onboarding.getStarted')}
                  </Text>
                  <View style={styles.ctaArrow}>
                    <Ionicons name="arrow-forward" size={16} color={dark.onBrand} />
                  </View>
                </Pressable>
              </View>

              <Pressable
                onPress={openLogin}
                accessibilityRole="button"
                accessibilityLabel={t('onboarding.login')}
                hitSlop={8}
                style={styles.login}
              >
                <Text numberOfLines={1} style={styles.loginPrompt}>
                  {`${t('onboarding.loginPrompt')} `}
                  <Text style={styles.loginLink}>{t('onboarding.login')}</Text>
                </Text>
              </Pressable>
            </View>
          </GlassContainer>
        </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  glow: { position: 'absolute', borderRadius: RADIUS.pill },
  badge: {
    paddingHorizontal: 16,
    height: 32,
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 122, 0, 0.35)',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  badgeText: {
    fontSize: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: '#FFC59A',
  },
  artFrameShadow: {
    borderRadius: RADIUS.xl,
    backgroundColor: '#0B1220',
    shadowColor: '#000000',
    shadowOpacity: 0.55,
    shadowRadius: 48,
    shadowOffset: { width: 0, height: 20 },
    elevation: 16,
  },
  artFrame: {
    flex: 1,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    backgroundColor: '#0B1220',
  },
  artBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  wordmark: {
    fontSize: 38,
    lineHeight: 42,
    fontWeight: '700',
    letterSpacing: -1.5,
    color: dark.ink,
  },
  tagline: {
    fontSize: 13,
    lineHeight: 22,
    color: dark.muted,
  },
  // Soya alohida tashqi View'da: overflow hidden + elevation birga bo'lsa
  // Android'da soya kesilib ko'rinmay ketadi.
  ctaShadow: {
    marginTop: 24,
    width: '100%',
    borderRadius: RADIUS.pill,
    backgroundColor: dark.brand,
    shadowColor: dark.brand,
    shadowOpacity: 0.5,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  cta: {
    width: '100%',
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: RADIUS.pill,
  },
  ctaHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
  ctaArrow: {
    position: 'absolute',
    right: 16,
    width: 32,
    height: 32,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(26, 11, 0, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
  login: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginPrompt: { fontSize: 13, color: dark.muted },
  loginLink: { fontSize: 13, fontWeight: '600', color: dark.ink },
});
