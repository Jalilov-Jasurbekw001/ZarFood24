import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { CartButton } from '../components/CartButton';
import { CartDrawer } from '../components/CartDrawer';
import { DishSheet } from '../components/DishSheet';
import { EmptyState } from '../components/EmptyState';
import { GlassCard, GlassContainer } from '../components/GlassContainer';
import { QtyStepper } from '../components/QtyStepper';
import { RemoteImage } from '../components/RemoteImage';
import { Skeleton } from '../components/Skeleton';
import { formatEta, formatNumber, formatSum } from '../lib/format';
import { light } from '../lib/haptics';
import { useMockLoading } from '../lib/useMockLoading';
import { RESTAURANTS } from '../mock/restaurants';
import type { Dish } from '../mock/restaurants';
import type { RootStackParamList } from '../navigation/types';
import { findLine, selectCount, selectTotal, useCartStore } from '../store/cart';
import { useLocaleStore } from '../store/locale';
import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import { dishUnitPrice, dishesOfRestaurant, groupDishes } from '../utils/menu';

type Props = NativeStackScreenProps<RootStackParamList, 'Restaurant'>;

const TOAST_DURATION = 2000;
const SKELETON_ROWS = [0, 1, 2, 3];

export function RestaurantScreen({ route, navigation }: Props) {
  const { t } = useTranslation();
  const { colors, glass } = useTheme();
  const locale = useLocaleStore((state) => state.locale);
  const insets = useSafeAreaInsets();
  const { restaurantId } = route.params;
  const loading = useMockLoading(400);

  const restaurant = RESTAURANTS.find((item) => item.id === restaurantId);
  const groups = groupDishes(dishesOfRestaurant(restaurantId));

  const [sheetDish, setSheetDish] = useState<Dish | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const lines = useCartStore((state) => state.lines);
  const cartRestaurantId = useCartStore((state) => state.restaurantId);
  const cartCount = useCartStore(selectCount);
  const cartTotal = useCartStore((state) =>
    selectTotal(
      state,
      restaurant ? { deliveryFee: restaurant.deliveryFee } : null,
      dishUnitPrice,
    ),
  );
  const addLine = useCartStore((state) => state.addLine);
  const setQty = useCartStore((state) => state.setQty);
  const clearCart = useCartStore((state) => state.clear);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  if (!restaurant) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center px-[16px]">
        <Text className="font-semibold text-[16px] text-ink">
          {t('restaurant.notFound')}
        </Text>
        <Button
          label={t('common.back')}
          onPress={() => navigation.goBack()}
                            className="mt-[16px] w-[180px]"
        />
      </SafeAreaView>
    );
  }

  const showToast = () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToastVisible(true);
    Animated.timing(toastOpacity, {
      toValue: 1,
      duration: 160,
      useNativeDriver: true,
    }).start();
    toastTimer.current = setTimeout(() => {
      Animated.timing(toastOpacity, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setToastVisible(false);
      });
    }, TOAST_DURATION);
  };

  const commitAdd = (dish: Dish, modifierIds: string[], qty: number) => {
    addLine(dish, modifierIds);
    if (qty > 1) {
      const line = findLine(useCartStore.getState().lines, dish.id, modifierIds);
      if (line) setQty(line.lineId, line.qty + qty - 1);
    }
    light();
    setSheetDish(null);
    showToast();
  };

  const addWithConfirm = (dish: Dish, modifierIds: string[], qty: number) => {
    if (cartRestaurantId && cartRestaurantId !== dish.restaurantId) {
      Alert.alert(
        t('restaurant.switchCartTitle'),
        t('restaurant.switchCartText'),
        [
          { text: t('common.cancel'), style: 'cancel' },
          {
            text: t('restaurant.switchCartConfirm'),
            style: 'destructive',
            onPress: () => {
              clearCart();
              commitAdd(dish, modifierIds, qty);
            },
          },
        ],
      );
      return;
    }
    commitAdd(dish, modifierIds, qty);
  };

  const showCartBar = cartCount > 0 && cartRestaurantId === restaurant.id;
  const delivery =
    restaurant.deliveryFee === 0
      ? t('restaurant.freeDelivery')
      : formatNumber(restaurant.deliveryFee);
  const eta = formatEta(restaurant.etaMin, restaurant.etaMax, locale);
  const meta = `${eta} · ${t('restaurant.deliveryLabel', {
    price: delivery,
  })} · ${t('restaurant.minOrderDotted', {
    price: formatNumber(restaurant.minOrder),
  })}`;

  return (
    <View className="flex-1">
      <ScrollView overScrollMode="never"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: showCartBar ? 136 : 32 }}
      >
        {loading ? (
          <View>
            <Skeleton width="100%" height={240} radius={0} />
            <View className="px-[16px] pt-[16px]">
              <Skeleton width={180} height={20} />
              <View className="mt-[16px]">
                <Skeleton width={140} height={14} />
              </View>
              <View className="mt-[8px]">
                <Skeleton width={220} height={13} />
              </View>
            </View>
            {SKELETON_ROWS.map((row) => (
              <GlassCard key={row} flat padding={16} style={{ marginHorizontal: 16, marginTop: 8 }}>
                <View className="flex-row items-start">
                  <View className="mr-[16px] flex-1">
                    <Skeleton width="80%" height={15} />
                    <View className="mt-[8px]">
                      <Skeleton width="60%" height={12} />
                    </View>
                    <View className="mt-[16px]">
                      <Skeleton width={80} height={14} />
                    </View>
                  </View>
                  <Skeleton width={88} height={88} radius={16} />
                </View>
              </GlassCard>
            ))}
          </View>
        ) : (
          <>
            <View>
              <RemoteImage
                uri={restaurant.image}
                style={{ width: '100%', height: 240 }}
                iconSize={36}
              />
              <View
                className="absolute left-0 right-0 flex-row items-center justify-between px-[16px]"
                style={{ top: insets.top + 8 }}
              >
                <GlassContainer radius={RADIUS.pill} padding={0} style={{ width: 48, height: 48 }}>
                  <Pressable
                    onPress={() => navigation.goBack()}
                    accessibilityRole="button"
                    accessibilityLabel={t('common.back')}
                    hitSlop={8}
                    className="h-[48px] w-[48px] items-center justify-center"
                  >
                    <Ionicons name="arrow-back" size={22} color={colors.ink} />
                  </Pressable>
                </GlassContainer>

                <CartButton
                  count={cartCount}
                  inverted
                  onPress={() => {
                    light();
                    setDrawerOpen(true);
                  }}
                />
              </View>
            </View>

            <GlassCard
              padding={16}
              style={{ marginHorizontal: 16, marginTop: -40, borderRadius: RADIUS.lg }}
            >
              <View className="flex-row items-center">
                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  className="mr-[8px] flex-1 font-bold text-[22px] text-ink"
                >
                  {restaurant.name}
                </Text>
                {restaurant.verified ? (
                  <Ionicons name="checkmark-circle" size={18} color={colors.good} />
                ) : null}
              </View>

              <View className="mt-[8px] flex-row items-center">
                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  className="mr-[8px] shrink text-[13px] text-muted"
                >
                  {restaurant.cuisine}
                </Text>
                <Ionicons name="star" size={12} color={colors.ink} />
                <Text className="ml-[4px] font-medium text-[13px] text-ink">
                  {restaurant.rating.toFixed(1)}
                </Text>
                <Text className="ml-[4px] text-[13px] text-muted">
                  {`(${formatNumber(restaurant.reviews)})`}
                </Text>
              </View>

              <Text numberOfLines={1} ellipsizeMode="tail" className="mt-[8px] text-[13px] text-muted">
                {meta}
              </Text>
            </GlassCard>

            {groups.length === 0 ? (
              <EmptyState
                icon="restaurant-outline"
                title={t('restaurant.emptyMenu')}
                text={t('restaurant.emptyMenuText')}
              />
            ) : (
              groups.map((section) => (
                <View key={section.group} className="mt-[24px]">
                  <Text
                    numberOfLines={1}
                    className="px-[16px] font-semibold text-[16px] text-ink"
                  >
                    {t(`categories.${section.group}`)}
                  </Text>

                  {section.dishes.map((dish) => {
                    const line = findLine(lines, dish.id);
                    return (
                      <Pressable
                        key={dish.id}
                        onPress={() => setSheetDish(dish)}
                        accessibilityRole="button"
                        accessibilityLabel={dish.name}
                        style={({ pressed }) => ({
                          marginHorizontal: 16,
                          marginTop: 8,
                          opacity: pressed ? 0.9 : 1,
                        })}
                      >
                        <GlassContainer flat padding={16} radius={RADIUS.md}>
                          <View className="flex-row items-start">
                            <View className="mr-[16px] flex-1">
                              <Text
                                numberOfLines={2}
                                ellipsizeMode="tail"
                                className="font-semibold text-[15px] text-ink"
                              >
                                {dish.name}
                              </Text>
                              <Text
                                numberOfLines={1}
                                ellipsizeMode="tail"
                                className="mt-[4px] text-[13px] text-muted"
                              >
                                {dish.description}
                              </Text>
                              <View className="mt-[8px] flex-row items-center">
                                <Text className="font-semibold text-[14px] text-ink">
                                  {formatSum(dish.price, locale)}
                                </Text>
                                <Text className="ml-[8px] text-[12px] text-muted">
                                  {t('dish.weight', { grams: dish.weightG })}
                                </Text>
                              </View>
                            </View>

                            <View style={{ width: 88, height: 88 }}>
                              <RemoteImage
                                uri={dish.image}
                                style={{ width: 88, height: 88, borderRadius: RADIUS.md }}
                                iconSize={24}
                                transition={120}
                              />
                              {line ? (
                                <View
                                  className="absolute -bottom-[8px] -right-[8px] rounded-pill p-[2px]"
                                  style={{
                                    backgroundColor: glass.bgStrong,
                                    borderWidth: 1,
                                    borderColor: glass.borderStrong,
                                  }}
                                >
                                  <QtyStepper
                                    value={line.qty}
                                    onMinus={() => setQty(line.lineId, line.qty - 1)}
                                    onPlus={() => setQty(line.lineId, line.qty + 1)}
                                  />
                                </View>
                              ) : (
                                <Pressable
                                  onPress={() => addWithConfirm(dish, [], 1)}
                                  hitSlop={8}
                                  accessibilityRole="button"
                                  accessibilityLabel={`${dish.name} — ${t('restaurant.cartLabel')}`}
                                  className="absolute -bottom-[8px] -right-[8px] h-[40px] w-[40px] items-center justify-center rounded-pill bg-brand"
                                  style={{
                                    borderWidth: 2,
                                    borderColor: colors.brand,
                                    shadowColor: colors.brand,
                                    shadowOpacity: 0.4,
                                    shadowRadius: 12,
                                    shadowOffset: { width: 0, height: 6 },
                                    elevation: 6,
                                  }}
                                >
                                  <Ionicons name="add" size={20} color={colors.onBrand} />
                                </Pressable>
                              )}
                            </View>
                          </View>
                        </GlassContainer>
                      </Pressable>
                    );
                  })}
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>

      {toastVisible && !loading ? (
        <Animated.View
          pointerEvents="none"
          style={{
            opacity: toastOpacity,
            position: 'absolute',
            left: 0,
            right: 0,
            alignItems: 'center',
            bottom: Math.max(insets.bottom, 16) + (showCartBar ? 104 : 16),
          }}
        >
          <GlassContainer tone="strong" radius={RADIUS.pill} padding={0} shadow>
            <View className="px-[16px] py-[8px]">
              <Text numberOfLines={1} className="font-medium text-[13px] text-ink">
                {t('restaurant.addedToCart')}
              </Text>
            </View>
          </GlassContainer>
        </Animated.View>
      ) : null}

      {showCartBar ? (
        <View
          className="absolute left-0 right-0 px-[16px]"
          style={{ bottom: Math.max(insets.bottom, 16) }}
          pointerEvents="box-none"
        >
          <GlassContainer tone="strong" radius={RADIUS.lg} padding={16} shadow blur={40}>
            <View className="flex-row items-center justify-between">
              <View className="flex-1">
                <Text className="text-[12px] text-muted">
                  {t('restaurant.cartBar', { count: cartCount })}
                </Text>
                <Text className="mt-[4px] font-bold text-[16px] text-ink">
                  {formatSum(cartTotal, locale)}
                </Text>
              </View>
              <Button
                label={t('restaurant.view')}
                onPress={() => {
                  light();
                  setDrawerOpen(true);
                }}
                className="ml-[16px]"
              />
            </View>
          </GlassContainer>
        </View>
      ) : null}

      <DishSheet
        dish={sheetDish}
        onClose={() => setSheetDish(null)}
        onAdd={addWithConfirm}
      />
      <CartDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </View>
  );
}
