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
import { useEffect, useMemo, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

// Splash'ni qo'lda boshqarish: aks holda u birinchi render'dayoq (hali
// fontlar/hydration tayyor emas — bo'sh `null` daraxt) yashirinib ketadi va
// standalone APK'da oq/krem miltillash chiqadi. Web/Expo Go'da bu lifecycle
// yo'q, shuning uchun dev'da muammo ko'rinmaydi.
SplashScreen.preventAutoHideAsync();

import { ThemeProvider, useTheme } from './src/theme/ThemeContext';

import { ErrorBoundary } from './src/components/ErrorBoundary';
import { WebAlertHost } from './src/components/WebAlertHost';
import { RootStack } from './src/navigation/RootStack';
import RestaurantPreview from './src/features/restaurant/RestaurantPreview';

// Build-time flag only; this is not a role or authentication check.
const restaurantPreview = process.env.EXPO_PUBLIC_RESTAURANT_PREVIEW === '1';
import { useAuthStore } from './src/store/auth';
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
  const authHydrated = useAuthStore((state) => state.hydrated);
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
  const ready = (fontsLoaded || !!fontError) && (restaurantPreview || hydrated);

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {
        // Splash allaqachon yashiringan bo'lishi mumkin — e'tiborsiz.
      });
    }
  }, [ready]);

  // Sessiyani tiklash (httpOnly cookie orqali refresh) splash'ni kutdirmaydi —
  // foydalanuvchi darhol ilovadan foydalana boshlaydi.
  useEffect(() => {
    if (!restaurantPreview && ready && authHydrated) void useAuthStore.getState().restore();
  }, [ready, authHydrated]);

  if (!ready) {
    // SplashScreen.preventAutoHideAsync sabab native splash ko'rinishida qoladi.
    return null;
  }

  return (
    <WebPhoneFrame>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <ThemeProvider>
          <ErrorBoundary>
            {restaurantPreview ? <RestaurantPreview /> : <NavigationRoot />}
          </ErrorBoundary>
          <WebAlertHost />
        </ThemeProvider>
      </SafeAreaProvider>
    </WebPhoneFrame>
  );
}

/**
 * Faqat web'da: desktop brauzerda ilovani telefon kengligidagi (maks. 430px)
 * ramkada ko'rsatadi — localhost'dagi ko'rinish APK bilan bir xil bo'ladi.
 * Native platformalarda hech narsani o'zgartirmaydi.
 */
function WebPhoneFrame({ children }: { children: ReactNode }) {
  if (Platform.OS !== 'web') {
    return <>{children}</>;
  }

  return (
    <View style={styles.webBackdrop}>
      <View style={styles.webFrame}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  webBackdrop: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#0B1020',
  },
  webFrame: {
    flex: 1,
    width: '100%',
    maxWidth: 430,
    overflow: 'hidden',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    shadowColor: '#000000',
    shadowOpacity: 0.45,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 0 },
    elevation: 24,
  },
});