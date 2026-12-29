import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useNavigation, type CompositeNavigationProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CartButton } from '../components/CartButton';
import { CartDrawer } from '../components/CartDrawer';
import { NotificationButton } from '../components/NotificationButton';
import { NotificationsSheet } from '../components/NotificationsSheet';
import { PopularRestaurantCard } from '../components/PopularRestaurantCard';
import { RemoteImage } from '../components/RemoteImage';
import { Text } from '../components/Text';
import { useState } from 'react';
import { light } from '../lib/haptics';
import { NOTIFICATIONS } from '../mock/notifications';
import { CATEGORIES, DISHES, RESTAURANTS } from '../mock/restaurants';
import type { RootStackParamList, TabParamList } from '../navigation/types';
import { selectCount, useCartStore } from '../store/cart';
import { useCheckoutStore } from '../store/checkout';
import { useNotificationsStore } from '../store/notifications';
import { useTheme } from '../theme/ThemeContext';
import { CATEGORY_ICONS, getTopRestaurants } from '../utils/restaurants';

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'Home'>,
  NativeStackNavigationProp<RootStackParamList>
>;
const featured = getTopRestaurants(RESTAURANTS, 3);

export function HomeScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const cartCount = useCartStore(selectCount);
  const address = useCheckoutStore((state) => state.address);
  const readIds = useNotificationsStore((state) => state.readIds);
  const unreadCount = NOTIFICATIONS.filter((item) => !readIds.includes(item.id)).length;

  const openSearch = () => { light(); navigation.navigate('Search'); };
  return (
    <SafeAreaView edges={['top']} className="flex-1">
      <ScrollView showsVerticalScrollIndicator={false} overScrollMode="never"
        contentContainerStyle={{ paddingBottom: 96 + Math.max(insets.bottom, 16) }}>
        <View style={{ paddingHorizontal: 16, paddingTop: 14 }}>
          <View className="flex-row items-center justify-between">
            <View className="flex-1 mr-[10px]">
              <Text className="font-bold text-[25px] text-ink" style={{ letterSpacing: -1 }}>
                {t('onboarding.wordmark')}<Text style={{ color: colors.brandInk }}>{t('onboarding.wordmarkAccent')}</Text>
              </Text>
              <Pressable onPress={() => { light(); navigation.navigate('Profile'); }}
                accessibilityRole="button" accessibilityLabel={t('profile.addresses')}
                style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 5 }}>
                <Ionicons name="location-outline" size={17} color={colors.brandInk} />
                <Text numberOfLines={1} className="flex-1 font-medium text-[13px] text-muted">{address.trim() || t('home.selectAddress')}</Text>
                <Ionicons name="chevron-down" size={14} color={colors.muted} />
              </Pressable>
            </View>
            <View className="flex-row items-center" style={{ gap: 8 }}>
              <NotificationButton count={unreadCount} onPress={() => { light(); setNotificationsOpen(true); }} />
              <CartButton count={cartCount} onPress={() => { light(); setDrawerOpen(true); }} />
            </View>
          </View>

          <Pressable onPress={openSearch} accessibilityRole="button" accessibilityLabel={t('search.placeholder')}
            style={{ minHeight: 54, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12, marginTop: 8 }}>
            <Ionicons name="search-outline" size={22} color={colors.muted} />
            <Text className="flex-1 text-[14px] text-muted">{t('search.placeholder')}</Text>
            <Ionicons name="arrow-forward" size={18} color={colors.brandInk} />
          </Pressable>

          <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.brandSoft, borderRadius: 24, padding: 16, marginTop: 18, gap: 12 }}>
            <View className="flex-1">
              <Text className="font-bold text-[23px] text-ink" style={{ letterSpacing: -0.5 }}>{t('home.discoverTitle')}</Text>
              <Text className="mt-[6px] text-[13px] text-muted" style={{ lineHeight: 19 }}>{t('home.discoverSubtitle')}</Text>
              <Pressable onPress={openSearch} accessibilityRole="button"
                style={{ marginTop: 14, paddingHorizontal: 14, paddingVertical: 10, minHeight: 44, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.brand, borderRadius: 14 }}>
                <Text className="font-semibold text-[13px]" style={{ color: colors.onBrand }}>{t('home.discoverAction')}</Text>
                <Ionicons name="arrow-forward" size={15} color={colors.onBrand} />
              </Pressable>
            </View>
            {DISHES[0] ? <RemoteImage uri={DISHES[0].image} style={{ width: 100, height: 116, borderRadius: 20 }} iconSize={26} /> : null}
          </View>

          <Text className="mt-[26px] mb-[12px] font-bold text-[20px] text-ink" style={{ letterSpacing: -0.4 }}>{t('home.categoryTitle')}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
            {CATEGORIES.map((category) => (
              <Pressable key={category} onPress={() => { light(); navigation.navigate('Restaurants', { category }); }}
                accessibilityRole="button" accessibilityLabel={t(`categories.${category}`)} style={{ flex: 1, minWidth: 0, alignItems: 'center', gap: 8 }}>
                <View style={{ width: '100%', aspectRatio: 1, maxWidth: 80, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={CATEGORY_ICONS[category]} size={26} color={colors.brandInk} />
                </View>
                <Text className="text-center font-medium text-[11px] text-ink" style={{ lineHeight: 15 }}>{t(`categories.${category}`)}</Text>
              </Pressable>
            ))}
          </View>

          <View className="mt-[28px] mb-[12px] flex-row items-center justify-between">
            <Text className="flex-1 mr-[8px] font-bold text-[20px] text-ink" style={{ letterSpacing: -0.4 }}>{t('home.popular')}</Text>
            <Pressable onPress={() => navigation.navigate('Restaurants')} accessibilityRole="button"
              style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: 4 }}>
              <Text style={{ color: colors.brandInk }} className="font-semibold text-[13px]">{t('home.all')}</Text>
              <Ionicons name="arrow-forward" size={15} color={colors.brandInk} />
            </Pressable>
          </View>
          <View style={{ gap: 12 }}>
            {featured.map((restaurant, index) => (
              <PopularRestaurantCard key={restaurant.id} restaurant={restaurant} rank={index + 1}
                onPress={() => navigation.navigate('Restaurant', { restaurantId: restaurant.id })} />
            ))}
          </View>
        </View>
      </ScrollView>
      <CartDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <NotificationsSheet open={notificationsOpen} onClose={() => setNotificationsOpen(false)} />
    </SafeAreaView>
  );
}
