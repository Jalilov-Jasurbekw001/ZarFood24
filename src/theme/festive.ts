import { darkGlass } from './tokens';
import type { ColorTokens, GlassTokens } from './tokens';

/**
 * Yangi yil (login) uchun bayramona tungi palitra:
 * midnight blue fon, oltin aksent, crimson xato va kumush ikkinchi darajali matn.
 * Login ekrani ThemeContext'ni shu tokenlar bilan qoplaydi — barcha auth
 * komponentlari (input, label, xato) avtomatik bayram ranglarida ishlaydi.
 */
export const festive = {
  midnight: '#050919',
  midnightMid: '#0B1434',
  midnightSoft: '#1A1238',
  gold: '#F5C451',
  goldLight: '#FFE7A3',
  goldDeep: '#D69A2D',
  goldInk: '#221704',
  crimson: '#C8323C',
  silver: '#C9D2E6',
} as const;

export const festiveTokens: ColorTokens = {
  cream: festive.midnight,
  surface: 'rgba(15, 24, 54, 0.92)',
  sunken: 'rgba(255, 255, 255, 0.06)',
  elev3: '#182448',
  ink: '#F7F4EA',
  muted: '#A9B4CE',
  inverse: festive.midnight,
  onBrand: festive.goldInk,
  brand: festive.gold,
  brandSoft: 'rgba(245, 196, 81, 0.16)',
  brandInk: '#F9DB8C',
  brandDeep: festive.goldDeep,
  good: '#3FB97A',
  goodSoft: 'rgba(63, 185, 122, 0.18)',
  bad: '#FF7B7B',
  badSoft: 'rgba(200, 50, 60, 0.24)',
  warning: '#FBBF24',
  warningSoft: 'rgba(251, 191, 36, 0.16)',
  info: '#7FB4FF',
  infoSoft: 'rgba(127, 180, 255, 0.16)',
  line: 'rgba(255, 255, 255, 0.16)',
  divider: 'rgba(255, 255, 255, 0.1)',
  scrim: 'rgba(4, 8, 20, 0.72)',
  white: '#FFFFFF',
};

export const festiveGlass: GlassTokens = {
  ...darkGlass,
  bg: 'rgba(14, 24, 54, 0.55)',
  bgStrong: 'rgba(11, 19, 46, 0.72)',
  border: 'rgba(245, 196, 81, 0.22)',
  borderStrong: 'rgba(245, 196, 81, 0.4)',
  highlight: 'rgba(255, 231, 163, 0.26)',
  accentBg: 'rgba(245, 196, 81, 0.14)',
  accentBorder: 'rgba(245, 196, 81, 0.38)',
  shadowColor: '#02040C',
  shadowOpacity: 0.5,
  shadowRadius: 28,
  shadowOffsetY: 14,
  ambient: [festive.midnight, festive.midnightMid, festive.midnightSoft],
  glowWarm: 'rgba(245, 196, 81, 0.24)',
  glowCool: 'rgba(200, 50, 60, 0.2)',
  glowSoft: 'rgba(245, 196, 81, 0.14)',
  tint: 'dark',
};
