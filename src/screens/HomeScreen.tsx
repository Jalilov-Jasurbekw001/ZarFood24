import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Text } from '../components/Text';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { CartButton } from '../components/CartButton';
import { CartDrawer } from '../components/CartDrawer';
import { EmptyState } from '../components/EmptyState';
import { GlassCard, GlassContainer } from '../components/GlassContainer';
import { RemoteImage } from '../components/RemoteImage';
import { RestaurantCard } from '../components/RestaurantCard';
import { Skeleton } from '../components/Skeleton';
import { light } from '../lib/haptics';
import { DISHES, RESTAURANTS, type Restaurant } from '../mock/restaurants';
import type { RootStackParamList } from '../navigation/types';
import { selectCount, useCartStore } from '../store/cart';
import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import { sortByPopularity } from '../utils/restaurants';

const LOAD_DELAY = 600;
const REFRESH_DELAY = 800;
const SKELETON_ITEMS = [0, 1, 2];
const promoDish = DISHES[0];

function CardSkeleton() {
  return (
    <GlassCard padding={0} style={{ width: 216 }}>
      <Skeleton width={216} height={120} radius={0} />
      <View className="px-[16px] py-[16px]">
        <Skeleton width={140} height={14} />
        <View className="mt-[8px]">
          <Skeleton width={104} height={12} />
        </View>
        <View className="mt-[8px]">
          <Skeleton width={168} height={12} />
        </View>
      </View>
    </GlassCard>
  );
}

export function HomeScreen() {
  const { t } = useTranslation();
  const { colors, glass } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const cartCount = useCartStore(selectCount);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setRestaurants(RESTAURANTS);
      setLoading(false);
    }, LOAD_DELAY);
    return () => clearTimeout(timer);
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => {
      setRestaurants(RESTAURANTS);
      setRefreshing(false);
    }, REFRESH_DELAY);
  }, []);

  const onRetry = useCallback(() => {
    setLoading(true);
    setTimeout(() => {
      setRestaurants(RESTAURANTS);
      setLoading(false);
    }, LOAD_DELAY);
  }, []);

  const isEmpty = !loading && restaurants.length === 0;
  const dailyOffer = restaurants.find((item) => item.tags.includes('discount'));

  /** Qidiruv va kategoriyalar «Qidiruv» tabiga ko'chdi — Home faqat tanlovni ko'rsatadi. */
  const popular = useMemo(() => sortByPopularity(restaurants), [restaurants]);

  const openAllRestaurants = useCallback(() => {
    light();
    navigation.navigate('Restaurants');
  }, [navigation]);

  /** Promo bannerdagi kichik CTA — chegirmali restoran menyusini ochadi. */
  const openPromo = useCallback(() => {
    if (!dailyOffer) return;
    light();
    navigation.navigate('Restaurant', { restaurantId: dailyOffer.id });
  }, [dailyOffer, navigation]);

  const renderCard = useCallback(
    ({ item }: { item: Restaurant }) => (
      <RestaurantCard
        restaurant={item}
        variant="grid"
        onPress={() => navigation.navigate('Restaurant', { restaurantId: item.id })}
      />
    ),
    [navigation],
  );

  return (
    <SafeAreaView edges={['top']} className="flex-1">
      <ScrollView overScrollMode="never"
        showsVerticalScrollIndicator={false}
        // Floating tab bar bu joyda turadi: balandligi 72 + pastki inset + 16 bo'shliq.
        contentContainerStyle={{ paddingBottom: 88 + Math.max(insets.bottom, 16) }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.brand}
            colors={[colors.brand]}
          />
        }
      >
        <View className="px-[16px] pt-[8px]">
          <View className="flex-row items-center justify-between">
            <View className="mr-[8px] flex-1">
              <Text numberOfLines={1} ellipsizeMode="tail" className="font-bold text-[20px] text-ink">
                {t('onboarding.wordmark')}
                <Text style={{ color: colors.brand }}>{t('onboarding.wordmarkAccent')}</Text>
              </Text>

              <Pressable
                onPress={() => light()}
                accessibilityRole="button"
                accessibilityLabel={t('home.address')}
                hitSlop={8}
                className="mt-[4px] flex-row items-center"
              >
                <Ionicons name="location-sharp" size={13} color={colors.muted} />
                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  className="mx-[4px] shrink text-[12px] text-muted"
                >
                  {t('home.address')}
                </Text>
                <Ionicons name="chevron-down" size={13} color={colors.muted} />
              </Pressable>
            </View>

            <View className="flex-row items-center">
              <GlassContainer radius={RADIUS.pill} padding={0} style={{ width: 40, height: 40 }}>
                <Pressable
                  onPress={() => light()}
                  accessibilityRole="button"
                  accessibilityLabel={t('home.notifications')}
                  hitSlop={8}
                  className="relative h-[40px] w-[40px] items-center justify-center"
                >
                  <Ionicons name="notifications-outline" size={20} color={colors.ink} />
                  <View className="absolute right-[10px] top-[8px] h-[8px] w-[8px] rounded-pill bg-brand" />
                </Pressable>
              </GlassContainer>
              <View className="ml-[8px]">
                <CartButton
                  count={cartCount}
                  onPress={() => {
                    light();
                    setDrawerOpen(true);
                  }}
                />
              </View>
            </View>
          </View>

          <View className="mt-[16px]">
            <GlassContainer tone="accent" radius={RADIUS.lg} padding={16} shadow>
              <View className="flex-row items-center justify-between">
                <View className="flex-1 pr-[16px]">
                  <Text numberOfLines={2} className="font-bold text-[18px] text-ink">
                    {t('home.promoTitle')}
                  </Text>
                  <Text numberOfLines={1} className="mt-[8px] text-[13px] text-muted">
                    {t('home.promoSubtitle')}
                  </Text>
                  <Pressable
                    onPress={openPromo}
                    accessibilityRole="button"
                    accessibilityLabel={t('home.promoAction')}
                    hitSlop={8}
                    className="mt-[16px] h-[40px] flex-row items-center self-start rounded-pill bg-brand px-[16px]"
                  >
                    <Text
                      numberOfLines={1}
                      className="font-semibold text-[12px]"
                      style={{ color: colors.onBrand }}
                    >
                      {t('home.promoAction')}
                    </Text>
                    <Ionicons
                      name="arrow-forward"
                      size={12}
                      color={colors.onBrand}
                      style={{ marginLeft: 8 }}
                    />
                  </Pressable>
                </View>
                <RemoteImage
                  uri={promoDish.image}
                  style={{
                    width: 72,
                    height: 72,
                    borderRadius: 36,
                    borderWidth: 1,
                    borderColor: glass.borderStrong,
                  }}
                  iconSize={20}
                />
              </View>
            </GlassContainer>
          </View>
        </View>

        {isEmpty ? (
          <EmptyState
            icon="storefront-outline"
            title={t('home.emptyTitle')}
            text={t('home.emptyText')}
            actionLabel={t('common.retry')}
            onAction={onRetry}
          />
        ) : (
          <>
            <View className="mt-[24px] flex-row items-center justify-between px-[16px]">
              <View className="flex-1 pr-[8px]">
                <Text className="font-semibold text-[16px] text-ink">{t('home.popular')}</Text>
                {loading ? null : (
                  <Text className="mt-[2px] text-[12px] text-muted">
                    {t('home.restaurantsCount', { count: popular.length })}
                  </Text>
                )}
              </View>
              <Pressable
                onPress={openAllRestaurants}
                accessibilityRole="button"
                accessibilityLabel={t('home.all')}
                hitSlop={8}
              >
                <Text className="font-medium text-[13px] text-brand-ink">{t('home.all')}</Text>
              </Pressable>
            </View>

            {loading ? (
              <View className="mt-[16px] flex-row overflow-hidden gap-[16px] px-[16px]">
                {SKELETON_ITEMS.map((item) => (
                  <CardSkeleton key={item} />
                ))}
              </View>
            ) : (
              <FlatList overScrollMode="never"
                horizontal
                data={popular}
                keyExtractor={(item) => item.id}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                  paddingHorizontal: 16,
                  paddingTop: 16,
                  gap: 16,
                }}
                renderItem={renderCard}
              />
            )}

            {dailyOffer ? (
              <View className="mt-[24px] px-[16px]">
                <Text className="font-semibold text-[16px] text-ink">{t('home.dailyOffer')}</Text>
                <View className="mt-[16px]">
                  <RestaurantCard
                    restaurant={dailyOffer}
                    variant="row"
                    onPress={() =>
                      navigation.navigate('Restaurant', {
                        restaurantId: dailyOffer.id,
                      })
                    }
                  />
                  <View className="absolute left-[8px] top-[8px] rounded-pill bg-brand px-[8px] py-[4px]">
                    <Text
                      numberOfLines={1}
                      className="font-semibold text-[11px]"
                      style={{ color: colors.onBrand }}
                    >
                      {t('home.discount')}
                    </Text>
                  </View>
                </View>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
      <CartDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </SafeAreaView>
  );
}
