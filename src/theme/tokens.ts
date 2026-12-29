/**
 * Premium 2.0: centralized light/dark palette, solid surfaces and 8pt spacing.
 * Primary text and interactive color contrast are covered by token tests.
 */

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
  cream: '#FAF8F5',
  surface: '#FFFFFF',
  sunken: '#F2EFEA',
  elev3: '#ECE7DF',
  ink: '#211D19',
  muted: '#625C57',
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
  line: '#E7E2DB',
  divider: '#E2DCD4',
  scrim: 'rgba(26, 26, 26, 0.5)',
  white: '#FFFFFF',
};

export const darkTokens: ColorTokens = {
  cream: '#111827',
  surface: '#1B2434',
  sunken: '#242E40',
  elev3: '#2C374A',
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
  line: '#384457',
  divider: '#364254',
  scrim: 'rgba(0, 0, 0, 0.6)',
  white: '#FFFFFF',
};

// Premium 2.0: solid surfaces instead of repeated translucent blur layers.
export const lightGlass: GlassTokens = {
  blur: 0,
  bg: '#FFFFFF',
  bgStrong: '#FFFFFF',
  border: '#E7E2DB',
  borderStrong: '#DAD4CB',
  highlight: 'transparent',
  accentBg: '#FFF0DF',
  accentBorder: '#F3D6B6',
  shadowColor: '#332316',
  shadowOpacity: 0.07,
  shadowRadius: 10,
  shadowOffsetY: 4,
  ambient: ['#FAF8F5', '#FAF8F5', '#FAF8F5'],
  glowWarm: 'transparent',
  glowCool: 'transparent',
  glowSoft: 'transparent',
  scrim: 'rgba(26, 18, 6, 0.45)',
  tint: 'light',
};

export const darkGlass: GlassTokens = {
  blur: 0,
  bg: '#1B2434',
  bgStrong: '#202B3C',
  border: '#384457',
  borderStrong: '#4A5669',
  highlight: 'transparent',
  accentBg: '#38291F',
  accentBorder: '#67452E',
  shadowColor: '#000000',
  shadowOpacity: 0.16,
  shadowRadius: 10,
  shadowOffsetY: 4,
  ambient: ['#111827', '#111827', '#111827'],
  glowWarm: 'transparent',
  glowCool: 'transparent',
  glowSoft: 'transparent',
  scrim: 'rgba(6, 10, 20, 0.65)',
  tint: 'dark',
};

export function getTokens(theme: ResolvedTheme): ColorTokens {
  return theme === 'dark' ? darkTokens : lightTokens;
}

export function getGlass(theme: ResolvedTheme): GlassTokens {
  return theme === 'dark' ? darkGlass : lightGlass;
}
