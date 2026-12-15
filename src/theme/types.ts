/**
 * Theme tizimi turlari.
 *
 * Module-level mutable holat yo'q: barcha ranglar ThemeContext orqali
 * komponentlarga uzatiladi.
 */

import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export interface ColorTokens {
  // Background / surface
  cream: string; // primary background
  surface: string; // card
  sunken: string; // elevated surface / input
  elev3: string; // highest elevation
  // Text
  ink: string; // primary text
  muted: string; // secondary text
  inverse: string; // text on brand/accent
  onBrand: string; // text/icon on top of the orange CTA
  // Accent
  brand: string;
  brandSoft: string;
  brandInk: string;
  brandDeep: string;
  // Semantic
  good: string;
  goodSoft: string;
  bad: string;
  badSoft: string;
  warning: string;
  warningSoft: string;
  info: string;
  infoSoft: string;
  // Lines / overlays
  line: string;
  divider: string;
  scrim: string;
  white: string;
}

/**
 * Glassmorphism tokenlari. Ranglar emas, effekt qiymatlari ham shu yerda:
 * blur intensivligi, glass fon/border, soya va ambient gradient.
 */
export interface GlassTokens {
  /** BlurView intensivligi (0–100). */
  blur: number;
  /** Karta / panel uchun standart glass fon. */
  bg: string;
  /** Kuchliroq glass (modal, nav, sticky panel). */
  bgStrong: string;
  border: string;
  borderStrong: string;
  /** Yuqori chetidagi yorug'lik chizig'i (inner highlight). */
  highlight: string;
  /** Accent (orange) glass — promo, tanlangan element. */
  accentBg: string;
  accentBorder: string;
  shadowColor: string;
  shadowOpacity: number;
  shadowRadius: number;
  shadowOffsetY: number;
  /** Butun ekran orqasidagi gradient (3 stop). */
  ambient: readonly [string, string, string];
  /** Issiq glow — tepa chap burchak. */
  glowWarm: string;
  /** Sovuq (violet) glow — o'ng tomon. */
  glowCool: string;
  /** Pastki markazdagi yumshoq issiq glow. */
  glowSoft: string;
  /** Modal orqasidagi qorong'i qatlam. */
  scrim: string;
  tint: 'light' | 'dark';
}

/** 8pt grid shkalasi. */
export type Space = 0 | 8 | 16 | 24 | 32 | 40 | 48 | 56 | 64;

export interface ThemeContextValue {
  mode: ThemeMode;
  resolved: ResolvedTheme;
  colors: ColorTokens;
  glass: GlassTokens;
  setMode: (mode: ThemeMode) => void;
  /**
   * Android blur maqsadi: ThemeProvider ambient fonni BlurTargetView bilan
   * o'rab, refni shu yerga beradi. Barcha BlurView'lar (GlassContainer, tab
   * bar) `blurTarget` sifatida aynan shu refni oladi — docs talab qilgan
   * "bitta target, ko'p blur" namunasi. Android'da blur shu refsiz ishlamaydi;
   * iOS/web'da ref ishlatilmaydi (null qolishi mumkin).
   */
  blurTarget: RefObject<ComponentRef<typeof View> | null>;
}
