import './global.css';
import './src/i18n';

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import {
  DefaultTheme,
  NavigationContainer,
  type Theme,
} from '@react-navigation/native';
import * as SplashScreen from 'expo-splash-screen';
import {
  SafeAreaProvider,
  initialWindowMetrics,
} from 'react-native-safe-area-context';
import { useEffect, useMemo } from 'react';

// Splash'ni qo'lda boshqarish: aks holda u birinchi render'dayoq (hali
// fontlar/hydration tayyor emas — bo'sh `null` daraxt) yashirinib ketadi va
// standalone APK'da oq/krem miltillash chiqadi. Web/Expo Go'da bu lifecycle
// yo'q, shuning uchun dev'da muammo ko'rinmaydi.
SplashScreen.preventAutoHideAsync();

import { ThemeProvider, useTheme } from './src/theme/ThemeContext';

import { ErrorBoundary } from './src/components/ErrorBoundary';
import { RootStack } from './src/navigation/RootStack';
import { useOnboardingStore } from './src/store/onboarding';

function NavigationRoot() {
  const { colors } = useTheme();
  const navigationTheme: Theme = useMemo(
    () => ({
      ...DefaultTheme,
      colors: {
        ...DefaultTheme.colors,
        primary: colors.brand,
        // Transparent — aks holda navigator fonni to'liq bo'yab, ambient
        // gradientni yashirib qo'yadi.
        background: 'transparent',
        card: colors.surface,
        text: colors.ink,
        border: colors.line,
        notification: colors.brand,
      },
    }),
    [colors],
  );

  return (
    <NavigationContainer theme={navigationTheme}>
      <RootStack />
    </NavigationContainer>
  );
}

export default function App() {
  // Onboarding holati diskdan o'qilmaguncha kutamiz — aks holda har ochilishda
  // splash bir zum ko'rinib ketadi.
  const hydrated = useOnboardingStore((state) => state.hydrated);
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    // Google Fonts has no "Inter_700SemiBold"; the 700 weight ships as Inter_700Bold.
    // Registered under the tailwind token name so `font-bold` resolves.
    Inter_700SemiBold: Inter_700Bold,
  });

  // Font yuklash xatosi ham "tayyor" hisoblanadi — aks holda xato bo'lsa
  // ilova splash'da abadiy qolib ketadi (release'da buni hech kim ko'rmaydi).
  const ready = (fontsLoaded || !!fontError) && hydrated;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {
        // Splash allaqachon yashiringan bo'lishi mumkin — e'tiborsiz.
      });
    }
  }, [ready]);

  if (!ready) {
    // SplashScreen.preventAutoHideAsync sabab native splash ko'rinishda qoladi.
    return null;
  }

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <ThemeProvider>
        <ErrorBoundary>
          <NavigationRoot />
        </ErrorBoundary>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}