import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { CheckoutScreen } from '../screens/CheckoutScreen';
import { ConfirmationScreen } from '../screens/ConfirmationScreen';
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
      <Stack.Screen name="Tabs" component={RootTabs} />
      <Stack.Screen name="Restaurant" component={RestaurantScreen} />
      <Stack.Screen
        name="Restaurants"
        component={RestaurantsScreen}
        options={{ headerShown: true, title: t('restaurants.title') }}
      />
      <Stack.Screen
        name="Checkout"
        component={CheckoutScreen}
        options={{
          headerShown: true,
          title: t('checkout.title'),
          headerStyle: { backgroundColor: 'transparent' },
        }}
      />
      <Stack.Screen
        name="Payment"
        component={PaymentScreen}
        options={{ headerShown: true, title: t('payment.title') }}
      />
      <Stack.Screen
        name="Confirmation"
        component={ConfirmationScreen}
        options={{ headerShown: false, headerBackVisible: false }}
      />
      <Stack.Screen
        name="Tracking"
        component={TrackingScreen}
        options={{ headerShown: true, title: t('tracking.title') }}
      />
    </Stack.Navigator>
  );
}
