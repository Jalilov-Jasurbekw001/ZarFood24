import Ionicons from '@expo/vector-icons/Ionicons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { View, useWindowDimensions } from 'react-native';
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
const BAR_RADIUS = 24;
const BAR_MARGIN = 16;

export function RootTabs() {
  const { t } = useTranslation();
  const { colors, glass, resolved } = useTheme();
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
          backgroundColor: colors.surface,
          overflow: 'hidden',
          // Web'dagi box-shadow Android'da elevation'siz chizilmaydi —
          // shadow/* proplarining Android ekvivalenti shu.
          elevation: 4,
          shadowColor: glass.shadowColor,
          shadowOpacity: glass.shadowOpacity,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
        },
        tabBarLabelStyle: {
          fontFamily: 'Inter_500Medium',
          fontSize: labelSize,
          includeFontPadding: false,
        },
        tabBarIcon: ({ focused, color }) => (
          <View style={{ minWidth: 48, height: 32, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? colors.brandSoft : 'transparent' }}>
            <Ionicons name={focused ? ICONS[route.name].active : ICONS[route.name].inactive} size={21} color={color} />
          </View>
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
