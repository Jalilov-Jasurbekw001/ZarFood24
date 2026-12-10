import { getTokens, type ColorTokens, type GlassTokens, type ResolvedTheme } from './tokens';
import type { ThemeMode } from './types';

export { getGlass, getTokens, RADIUS, SPACE } from './tokens';
export type { ColorTokens, GlassTokens, ResolvedTheme, ThemeMode };

/**
 * Pure helper: mode + system scheme -> resolved theme.
 * Module-level mutable holat yo'q.
 */
export function resolveTheme(
  mode: ThemeMode,
  system: 'light' | 'dark' | null,
): ResolvedTheme {
  if (mode === 'system') return (system ?? 'light') === 'dark' ? 'dark' : 'light';
  return mode;
}
