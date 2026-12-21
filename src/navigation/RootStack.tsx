import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AmbientBackground } from '../components/AmbientBackground';
import { CheckoutScreen } from '../screens/CheckoutScreen';
import { ConfirmationScreen } from '../screens/ConfirmationScreen';
import { ForgotPasswordScreen } from '../screens/ForgotPasswordScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { PaymentScreen } from '../screens/PaymentScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { RestaurantsScreen } from '../screens/RestaurantsScreen';
import { RestaurantScreen } from '../screens/RestaurantScreen';
import { TrackingScreen } from '../screens/TrackingScreen';
import { useOnboardingStore } from '../store/onboarding';
import { useTheme } from '../theme/ThemeContext';
import { RootTabs } from './RootTabs';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Har stack ekraniga o'z gradient fonini beradi. Ekranlar shaffof
 * (`contentStyle: transparent`) bo'lgani uchun, ularsiz Android native
 * stack o'tish vaqtida oyna fonini (app.json'dagi och krem) ko'rsatib
 * miltillardi — web DOM qatlamlarida bu ko'rinmasdi. Onboarding o'zining
 * to'q dizayniga ega, shuning uchun unga qo'llanmaydi.
 */
function withScreenBackground<P extends object>(Component: ComponentType<P>): ComponentType<P> {
  return function ScreenWithBackground(props: P) {
    return (
      <View style={{ flex: 1 }}>
        <AmbientBackground />
        <Component {...props} />
      </View>
    );
  };
}

export function RootStack() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  // App onboarding holati o'qilgandan keyingina shu komponentni chizadi,
  // shuning uchun qiymatni bir marta o'qish yetarli (faqat mount'da kerak).
  const seenOnboarding = useOnboardingStore.getState().seen;

  return (
    <Stack.Navigator
      initialRouteName={seenOnboarding ? 'Tabs' : 'Onboarding'}
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: 'transparent' },
        // Shaffof — ambient gradient header ostidan ham ko'rinadi.
        headerStyle: { backgroundColor: 'transparent' },
        headerTintColor: colors.ink,
        headerTitleStyle: {
          fontFamily: 'Inter_600SemiBold',
          fontSize: 16,
          color: colors.ink,
        },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: 'minimal',
      }}
    >
      <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ animation: 'fade' }} />
      <Stack.Screen
        name="Login"
        component={withScreenBackground(LoginScreen)}
        options={{ animation: 'fade_from_bottom' }}
      />
      <Stack.Screen
        name="Register"
        component={withScreenBackground(RegisterScreen)}
        options={{ animation: 'fade_from_bottom' }}
      />
      <Stack.Screen
        name="ForgotPassword"
        component={withScreenBackground(ForgotPasswordScreen)}
        options={{ animation: 'slide_from_right' }}
      />
      <Stack.Screen name="Tabs" component={withScreenBackground(RootTabs)} />
      <Stack.Screen name="Restaurant" component={withScreenBackground(RestaurantScreen)} />
      <Stack.Screen
        name="Restaurants"
        component={withScreenBackground(RestaurantsScreen)}
        options={{ headerShown: true, title: t('restaurants.title') }}
      />
      <Stack.Screen
        name="Checkout"
        component={withScreenBackground(CheckoutScreen)}
        options={{
          headerShown: true,
          title: t('checkout.title'),
          headerStyle: { backgroundColor: 'transparent' },
        }}
      />
      <Stack.Screen
        name="Payment"
        component={withScreenBackground(PaymentScreen)}
        options={{ headerShown: true, title: t('payment.title') }}
      />
      <Stack.Screen
        name="Confirmation"
        component={withScreenBackground(ConfirmationScreen)}
        options={{ headerShown: false, headerBackVisible: false }}
      />
      <Stack.Screen
        name="Tracking"
        component={withScreenBackground(TrackingScreen)}
        options={{ headerShown: true, title: t('tracking.title') }}
      />
    </Stack.Navigator>
  );
}
