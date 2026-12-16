/**
 * Markazlashtirilgan tokenlar (light + dark).
 *
 * Dark mode: fon #0F172A (deep slate), glass yuzalar oq rangning
 * 5–10% shaffofligi bilan. Light mode: iliq gradient fon ustida
 * 40–60% oq glass.
 *
 * Barcha matn kontrastlari WCAG 2.1 AA (>=4.5:1, katta matn >=3:1).
 */

import { Platform } from 'react-native';

import type {
  ColorTokens,
  GlassTokens,
  ResolvedTheme,
  Space,
} from './types';

export type {
  ColorTokens,
  GlassTokens,
  ResolvedTheme,
  Space,
  ThemeMode,
} from './types';

/** 8pt grid: barcha padding/margin/balandlik shu shkaladan olinadi. */
export const SPACE: Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', Space> = {
  xs: 8,
  sm: 16,
  md: 24,
  lg: 32,
  xl: 48,
};

/** 8pt gridga mos radiuslar. */
export const RADIUS = { sm: 8, md: 16, lg: 24, xl: 32, pill: 999 } as const;

export const lightTokens: ColorTokens = {
  cream: '#FFF8F0',
  surface: '#FFFFFF',
  sunken: '#F6EBDD',
  elev3: '#F3E4D3',
  ink: '#1A1A1A',
  muted: '#6B6259',
  inverse: '#FFFFFF',
  onBrand: '#1A1206',
  brand: '#FF7A00',
  brandSoft: '#FFE8D6',
  brandInk: '#B54800',
  brandDeep: '#E86A00',
  good: '#1F7A46',
  goodSoft: '#E3F3E9',
  bad: '#B42318',
  badSoft: '#FDECEA',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  info: '#1D4ED8',
  infoSoft: '#DBEAFE',
  line: '#EDE0D2',
  divider: '#E6D6C4',
  scrim: 'rgba(26, 26, 26, 0.5)',
  white: '#FFFFFF',
};

export const darkTokens: ColorTokens = {
  cream: '#0F172A',
  surface: '#16213A',
  sunken: '#1B2740',
  elev3: '#22304D',
  ink: '#F8FAFC',
  muted: '#9AA6B8',
  inverse: '#0F172A',
  onBrand: '#1A1206',
  brand: '#FF7A00',
  brandSoft: '#3A2410',
  brandInk: '#FFA45C',
  brandDeep: '#E86A00',
  good: '#3FB97A',
  goodSoft: '#1F3A2B',
  bad: '#F06A5B',
  badSoft: '#3A1F1C',
  warning: '#FBBF24',
  warningSoft: '#3A2F12',
  info: '#60A5FA',
  infoSoft: '#1E2A3A',
  line: '#26334D',
  divider: '#2E3C59',
  scrim: 'rgba(0, 0, 0, 0.6)',
  white: '#FFFFFF',
};

export const lightGlass: GlassTokens = {
  blur: 48,
  bg: 'rgba(255, 255, 255, 0.6)',
  bgStrong: 'rgba(255, 255, 255, 0.78)',
  border: 'rgba(15, 23, 42, 0.1)',
  borderStrong: 'rgba(15, 23, 42, 0.16)',
  highlight: 'rgba(255, 255, 255, 0.65)',
  accentBg: 'rgba(255, 122, 0, 0.12)',
  accentBorder: 'rgba(255, 122, 0, 0.32)',
  shadowColor: '#7A4A23',
  shadowOpacity: 0.14,
  shadowRadius: 24,
  shadowOffsetY: 8,
  ambient: ['#FFF9F3', '#FBEDE1', '#F4ECFB'],
  glowWarm: 'rgba(255, 122, 0, 0.22)',
  glowCool: 'rgba(126, 58, 242, 0.16)',
  glowSoft: 'rgba(255, 122, 0, 0.14)',
  scrim: 'rgba(26, 18, 6, 0.45)',
  tint: 'light',
};

export const darkGlass: GlassTokens = {
  blur: 28,
  bg: 'rgba(255, 255, 255, 0.06)',
  bgStrong: 'rgba(255, 255, 255, 0.1)',
  border: 'rgba(255, 255, 255, 0.13)',
  borderStrong: 'rgba(255, 255, 255, 0.18)',
  highlight: 'rgba(255, 255, 255, 0.1)',
  accentBg: 'rgba(255, 122, 0, 0.2)',
  accentBorder: 'rgba(255, 122, 0, 0.42)',
  shadowColor: '#000000',
  shadowOpacity: 0.45,
  shadowRadius: 24,
  shadowOffsetY: 12,
  ambient: ['#0B1020', '#0F172A', '#080B12'],
  glowWarm: 'rgba(255, 122, 0, 0.26)',
  glowCool: 'rgba(126, 58, 242, 0.34)',
  glowSoft: 'rgba(255, 122, 0, 0.20)',
  scrim: 'rgba(6, 10, 20, 0.6)',
  tint: 'dark',
};

export function getTokens(theme: ResolvedTheme): ColorTokens {
  return theme === 'dark' ? darkTokens : lightTokens;
}

export function getGlass(theme: ResolvedTheme): GlassTokens {
  const base = theme === 'dark' ? darkGlass : lightGlass;

  // Android'da dimezis blur faqat gradientni xiralashtiradi (webdagi
  // backdrop-filter ostidagi kontentni emas) va default `blurReductionFactor`
  // bilan yanada zaiflashiadi. Shuning uchun Android'da tint qatlamini
  // kuchaytramiz — glass yuzalar web bilan bir xil zichlikda o'qiladi.
  if (Platform.OS === 'android') {
    return theme === 'dark'
      ? {
          ...base,
          bg: 'rgba(255, 255, 255, 0.13)',
          bgStrong: 'rgba(255, 255, 255, 0.2)',
          accentBg: 'rgba(255, 122, 0, 0.26)',
        }
      : {
          ...base,
          bg: 'rgba(255, 255, 255, 0.72)',
          bgStrong: 'rgba(255, 255, 255, 0.86)',
          accentBg: 'rgba(255, 122, 0, 0.18)',
        };
  }

  return base;
}
