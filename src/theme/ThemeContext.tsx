import * as NavigationBar from 'expo-navigation-bar';
import { StatusBar } from 'expo-status-bar';
import { BlurTargetView } from 'expo-blur';
import { vars, useColorScheme as useNWColorScheme } from 'nativewind';
import { useContext, useEffect, useRef, type ComponentRef } from 'react';
import {
  Platform,
  StyleSheet,
  useColorScheme as useSystemColorScheme,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { getTokens, resolveTheme } from './colors';
import { getGlass } from './tokens';
import { AmbientBackground } from '../components/AmbientBackground';
import type { ColorTokens, ResolvedTheme } from './tokens';
import type { ThemeContextValue } from './types';
import { ThemeContext } from './context';
import { useThemeStore } from '../store/theme';

// Qayta eksport: mavjud importlar (`from '../theme/ThemeContext'`) buzilmaydi.
export { ThemeContext };

function toVars(tokens: ColorTokens): Record<string, string> {
  return {
    'color-cream': tokens.cream,
    'color-surface': tokens.surface,
    'color-sunken': tokens.sunken,
    'color-elev3': tokens.elev3,
    'color-ink': tokens.ink,
    'color-muted': tokens.muted,
    'color-inverse': tokens.inverse,
    'color-brand': tokens.brand,
    'color-brand-soft': tokens.brandSoft,
    'color-brand-ink': tokens.brandInk,
    'color-brand-deep': tokens.brandDeep,
    'color-good': tokens.good,
    'color-good-soft': tokens.goodSoft,
    'color-bad': tokens.bad,
    'color-bad-soft': tokens.badSoft,
    'color-warning': tokens.warning,
    'color-warning-soft': tokens.warningSoft,
    'color-info': tokens.info,
    'color-info-soft': tokens.infoSoft,
    'color-line': tokens.line,
    'color-divider': tokens.divider,
    'color-scrim': tokens.scrim,
  };
}

/**
 * Theme CSS o'zgaruvchilari (--color-ink va h.k.) — NativeWind ranglari uchun.
 * React Native `Modal` web'da dokument body'siga portal qilinadi va ThemeProvider
 * View'idan tashqarida qoladi; shuning uchun modal ildiziga shu stilni berish shart.
 */
export function themeVars(tokens: ColorTokens) {
  return vars(toVars(tokens));
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);
  const system = useSystemColorScheme();
  const resolved: ResolvedTheme = resolveTheme(mode, system ?? null);
  const tokens = getTokens(resolved);
  const glass = getGlass(resolved);

  const nw = useNWColorScheme();
  const opacity = useSharedValue(0);
  const prevResolved = useRef<ResolvedTheme>(resolved);
  // Android'da dimezisBlurView faqat BlurTargetView ref'i bilan ishlaydi.
  // Yagona target butun ekran bo'ylab — barcha glass yuzalar (karta, tab bar)
  // shu bitta fonni (ambient gradient) blur qiladi.
  const blurTargetRef = useRef<ComponentRef<typeof View> | null>(null);

  // Apply tokens to nativewind class + CSS vars (vars via root style).
  useEffect(() => {
    try {
      nw.setColorScheme(resolved);
    } catch {
      // darkMode 'class' bo'lmasa — e'tiborsiz
    }
    // Smooth transition: qisqa fade overlay
    if (prevResolved.current !== resolved) {
      opacity.value = 0;
      opacity.value = withTiming(1, { duration: 120 }, () => {
        opacity.value = withTiming(0, { duration: 120 });
      });
      prevResolved.current = resolved;
    }
  }, [resolved, nw, opacity]);

  // Status bar & navigation bar
  useEffect(() => {
    if (Platform.OS === 'android') {
      NavigationBar.setStyle(resolved === 'dark' ? 'light' : 'dark');
    }
  }, [resolved]);

  const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  const value: ThemeContextValue = {
    mode,
    resolved,
    colors: tokens,
    glass,
    setMode,
    blurTarget: blurTargetRef,
  };

  return (
    <ThemeContext.Provider value={value}>
      <View
        style={[{ flex: 1, backgroundColor: tokens.cream }, vars(toVars(tokens))]}
        className={resolved === 'dark' ? 'dark' : ''}
      >
        <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
        {Platform.OS === 'android' ? (
          <BlurTargetView
            ref={blurTargetRef}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          >
            <AmbientBackground />
          </BlurTargetView>
        ) : (
          <AmbientBackground />
        )}
        {children}
        <Animated.View
          pointerEvents="none"
          style={[
            { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: tokens.cream },
            animatedStyle,
          ]}
        />
      </View>
    </ThemeContext.Provider>
  );
}
