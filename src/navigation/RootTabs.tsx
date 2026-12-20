import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HomeScreen } from '../screens/HomeScreen';
import { OrdersScreen } from '../screens/OrdersScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { TabScene } from '../components/TabScene';
import { light } from '../lib/haptics';
import { useOrdersStore } from '../store/orders';
import { useTheme } from '../theme/ThemeContext';
import type { TabParamList } from './types';

type IconName = ComponentProps<typeof Ionicons>['name'];

const Tab = createBottomTabNavigator<TabParamList>();

const ICONS: Record<keyof TabParamList, { active: IconName; inactive: IconName }> = {
  Home: { active: 'home', inactive: 'home-outline' },
  Search: { active: 'search', inactive: 'search-outline' },
  Orders: { active: 'receipt', inactive: 'receipt-outline' },
  Profile: { active: 'person', inactive: 'person-outline' },
};

const BAR_HEIGHT = 72;
const BAR_RADIUS = 36;
const BAR_MARGIN = 16;

export function RootTabs() {
  const { t } = useTranslation();
  const { colors, glass, resolved, blurTarget } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // Tor telefonlarda (320–360) yorliqlar kesilmasligi uchun bar kengroq va shrift kichikroq.
  const narrow = width < 360;
  const barMargin = narrow ? 10 : BAR_MARGIN;
  const labelSize = narrow ? 10 : 11;

  const activeOrder = useOrdersStore((state) =>
    state.activeOrderId
      ? state.orders.find((order) => order.id === state.activeOrderId)
      : undefined,
  );
  const hasActiveOrder = activeOrder !== undefined && activeOrder.stage !== 'delivered';

  return (
    <Tab.Navigator
      screenListeners={{ tabPress: () => light() }}
      // Nofaol tab ekrani web'da DOM'da qoladi — shaffof ekran ostidan
      // ko'rinmasligi uchun har ekran TabScene ichida.
      //
      // `screenLayout` funksiyani chaqiradi, komponent sifatida render
      // qilmaydi. Shuning uchun `screenLayout={TabScene}` emas, element
      // qaytaradigan arrow kerak — aks holda hook noto'g'ri kontekstda
      // ishlaydi va ekran yashirilmaydi.
      screenLayout={({ children }) => <TabScene>{children}</TabScene>}
      screenOptions={({ route }) => ({
        headerShown: false,
        // Animatsiya yo'q: nofaol ekranlarni TabScene o'zi yashiradi.
        animation: 'none',
        // Light rejimda #FF7A00 oq fonda kontrasti past — to'q orange ishlatiladi.
        tabBarActiveTintColor: resolved === 'dark' ? colors.brand : colors.brandInk,
        tabBarInactiveTintColor: colors.muted,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          position: 'absolute',
          left: barMargin,
          right: barMargin,
          bottom: Math.max(insets.bottom, BAR_MARGIN),
          // minHeight: font-scale 1.3 da yorliqlar sig'ishi uchun bar o'sadi.
          minHeight: BAR_HEIGHT,
          paddingTop: 8,
          paddingBottom: 8,
          borderRadius: BAR_RADIUS,
          borderWidth: 1,
          borderTopWidth: 1,
          borderColor: glass.border,
          backgroundColor: 'transparent',
          overflow: 'hidden',
          // Web'dagi box-shadow Android'da elevation'siz chizilmaydi —
          // shadow/* proplarining Android ekvivalenti shu.
          elevation: 12,
          shadowColor: glass.shadowColor,
          shadowOpacity: glass.shadowOpacity,
          shadowRadius: 24,
          shadowOffset: { width: 0, height: 12 },
        },
        tabBarBackground: () => (
          <View style={{ flex: 1, borderRadius: BAR_RADIUS, overflow: 'hidden' }}>
            <BlurView
              intensity={glass.blur}
              tint={glass.tint}
              blurTarget={blurTarget}
              blurMethod="dimezisBlurViewSdk31Plus"
              blurReductionFactor={2}
              style={StyleSheet.absoluteFill}
            />
            <View style={[StyleSheet.absoluteFill, { backgroundColor: glass.bgStrong }]} />
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: 1,
                backgroundColor: glass.highlight,
              }}
            />
          </View>
        ),
        tabBarLabelStyle: {
          fontFamily: 'Inter_500Medium',
          fontSize: labelSize,
          includeFontPadding: false,
        },
        tabBarIcon: ({ focused, color }) => (
          <Ionicons
            name={focused ? ICONS[route.name].active : ICONS[route.name].inactive}
            size={22}
            color={color}
          />
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: t('nav.home') }} />
      <Tab.Screen name="Search" component={SearchScreen} options={{ title: t('nav.search') }} />
      <Tab.Screen
        name="Orders"
        component={OrdersScreen}
        options={{
          title: t('nav.orders'),
          tabBarBadge: hasActiveOrder ? '1' : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.brand,
            color: colors.onBrand,
            fontSize: 10,
            fontFamily: 'Inter_600SemiBold',
          },
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: t('nav.profile') }}
      />
    </Tab.Navigator>
  );
}
