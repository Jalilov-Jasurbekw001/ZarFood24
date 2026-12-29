import { BlurView } from 'expo-blur';
import { createContext, useContext, type ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '../theme/ThemeContext';
import { RADIUS, SPACE, darkGlass, lightGlass } from '../theme/tokens';

/**
 * Android `Modal` alohida oynada ochiladi — asosiy oynadagi BlurTargetView
 * unga ko'rinmaydi, dimezis blur esa maqsadsiz qora/bo'sh qatlam berishi
 * mumkin. Web/iOS'da bunday muammo yo'q (blur o'z qatlamini xiralashtiradi).
 * Shuning uchun modal ichidagi GlassContainer'lar Android'da ataylab
 * "flat" (tint) rejimda ishlaydi — ko'rinish web bilan deyarli bir xil,
 * chunki tint qatlami baribir chiziladi.
 *
 * DishSheet/CartDrawer/ProfileSheet modallarining ichini shuni o'rab oling.
 */
const ModalScopeContext = createContext(false);

export function ModalScope({ children }: { children: ReactNode }) {
  return <ModalScopeContext.Provider value={true}>{children}</ModalScopeContext.Provider>;
}

export type GlassTone = 'default' | 'strong' | 'accent';

type Props = {
  children?: ReactNode;
  /** Glass qatlam turi: oddiy, kuchli (modal/nav) yoki orange accent. */
  tone?: GlassTone;
  /** 8pt grid: 0, 8, 16, 24, 32. */
  padding?: 0 | 8 | 16 | 24 | 32;
  /** 8pt grid radiusi (default 24). Eski nom — `borderRadius` bilan bir xil. */
  radius?: number;
  /** Burchak radiusi (default 24). */
  borderRadius?: number;
  /** 'top' — faqat yuqori burchaklar yumaloq (bottom sheet uchun). */
  edge?: 'all' | 'top';
  /** Blur intensivligini override qilish. Eski nom — `intensity` bilan bir xil. */
  blur?: number;
  /** Blur kuchi, 0–100 (default: joriy theme qiymati). */
  intensity?: number;
  /**
   * Qaysi theme ranglarini olish: `theme` (default) — joriy light/dark,
   * `dark` — har doim dark glass (masalan, doim qorong'i splash ekran).
   */
  appearance?: 'theme' | 'dark' | 'light';
  /**
   * Performance rejimi: BlurView chizilmaydi, faqat yengil shaffof tint qoladi.
   * Uzun ro'yxatlardagi takrorlanuvchi qatorlar uchun (Android scroll silliqligi).
   */
  flat?: boolean;
  /** Tashqi soya (floating panel uchun). */
  shadow?: boolean;
  /** Yuqori chetidagi yorug'lik chizig'i. */
  highlight?: boolean;
  /**
   * Qo'shimcha fon tint (masalan bottom sheet uchun). Blur yetarlicha
   * to'smasa, matn o'qilishi uchun glass ustidan qo'llanadi.
   */
  tint?: string;
  className?: string;
  style?: StyleProp<ViewStyle>;
  /** Balandligi cheklangan ota konteyner ichida qisqarishga ruxsat beradi. */
  shrink?: boolean;
};

/**
 * Barcha shisha (glassmorphism) yuzalar uchun yagona komponent.
 *
 * Tarkibi: tashqi soya qatlami -> kesilgan (overflow hidden) qatlam ->
 * BlurView -> rang/border qatlami -> kontent.
 *
 * Rang va blur qiymatlari `useTheme().glass` dan olinadi, shuning uchun
 * light/dark almashganda avtomatik moslashadi.
 */
export function GlassContainer({
  children,
  tone = 'default',
  padding = 16,
  radius: radiusProp,
  borderRadius,
  edge = 'all',
  blur: blurProp,
  intensity: intensityProp,
  appearance = 'theme',
  flat = false,
  shadow = false,
  highlight = false,
  tint,
  className,
  style,
  shrink = false,
}: Props) {
  const { glass: themeGlass, blurTarget } = useTheme();
  const inModal = useContext(ModalScopeContext);
  const glass = appearance === 'dark' ? darkGlass : appearance === 'light' ? lightGlass : themeGlass;

  const radius = borderRadius ?? radiusProp ?? RADIUS.lg;
  const intensity = intensityProp ?? blurProp ?? glass.blur;
  // Android modal oynasida blurTarget topilmaydi — tint bilan cheklanamiz.
  const withBlur = !flat && glass.blur > 0 && intensity > 0 && !(Platform.OS === 'android' && inModal);

  const backgroundColor =
    tone === 'accent' ? glass.accentBg : tone === 'strong' ? glass.bgStrong : glass.bg;
  const borderColor =
    tone === 'accent' ? glass.accentBorder : tone === 'strong' ? glass.borderStrong : glass.border;

  const radii =
    edge === 'top'
      ? { borderTopLeftRadius: radius, borderTopRightRadius: radius }
      : { borderRadius: radius };

  return (
    <View
      className={className}
      style={[
        radii,
        shrink && styles.shrink,
        shadow && {
          // Android'da elevation soya ko'rinishi uchun View'da fon (outline) bo'lishi shart.
          backgroundColor,
          shadowColor: glass.shadowColor,
          shadowOpacity: glass.shadowOpacity,
          shadowRadius: glass.shadowRadius,
          shadowOffset: { width: 0, height: glass.shadowOffsetY },
          elevation: 2,
        },
        style,
      ]}
    >
      <View style={[styles.clip, radii, shrink && styles.shrink]}>
        {withBlur ? (
          <BlurView
            intensity={intensity}
            tint={glass.tint}
            blurTarget={blurTarget}
            blurMethod="dimezisBlurViewSdk31Plus"
            blurReductionFactor={2}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor,
              ...radii,
              borderWidth: 1,
              borderColor,
            },
          ]}
        />
        {tint ? (
          <View
            pointerEvents="none"
            style={[StyleSheet.absoluteFill, { backgroundColor: tint, ...radii }]}
          />
        ) : null}
        {highlight ? (
          <View
            pointerEvents="none"
            style={[
              styles.highlight,
              { backgroundColor: glass.highlight, borderTopLeftRadius: radius, borderTopRightRadius: radius },
            ]}
          />
        ) : null}
        <View style={[{ padding: padding as number }, shrink && styles.shrink]}>{children}</View>
      </View>
    </View>
  );
}

/** Karta varianti: bir xil glass, lekin soya bilan (floating card). */
export function GlassCard(props: Props) {
  return <GlassContainer shadow {...props} />;
}

/** 8pt spacing konstantasi qulaylik uchun. */
export const GLASS_SPACE = SPACE;

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  shrink: { flexShrink: 1, minHeight: 0 },
  highlight: { position: 'absolute', top: 0, left: 0, right: 0, height: 1 },
});
