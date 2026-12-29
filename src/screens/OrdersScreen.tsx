import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { memo, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';
import { Text } from '../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { GlassContainer } from '../components/GlassContainer';
import { nextOpenLabel } from '../components/OpeningHours';
import { PressableScale } from '../components/PressableScale';
import { alert } from '../lib/alert';
import { formatDate, formatSum } from '../lib/format';
import { useNow } from '../lib/useNow';
import { error as errorHaptic, light } from '../lib/haptics';
import { STAGE_LABEL_KEY } from '../lib/orderStatus';
import type { RootStackParamList, TabParamList } from '../navigation/types';
import { RESTAURANTS, type Dish } from '../mock/restaurants';
import { MAX_LINE_QTY, useCartStore } from '../store/cart';
import { useLocaleStore, type Locale } from '../store/locale';
import { useOrdersStore, type Order } from '../store/orders';
import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import { dayLabel } from '../utils/date';
import { getOpenState } from '../utils/hours';
import { findDish } from '../utils/menu';

type OrdersNav = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'Orders'>,
  NativeStackNavigationProp<RootStackParamList>
>;

type Row = { type: 'header'; key: string; label: string } | { type: 'order'; key: string; order: Order };

function buildRows(orders: Order[], locale: Locale): Row[] {
  const rows: Row[] = [];
  let currentLabel = '';
  for (const order of orders) {
    const label = dayLabel(order.placedAt, locale);
    if (label !== currentLabel) {
      currentLabel = label;
      rows.push({ type: 'header', key: `h:${label}`, label });
    }
    rows.push({ type: 'order', key: `o:${order.id}`, order });
  }
  return rows;
}

const OrderRow = memo(function OrderRow({
  order,
  onOpen,
  onReorder,
}: {
  order: Order;
  onOpen: (id: string) => void;
  onReorder: (order: Order) => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const locale = useLocaleStore((state) => state.locale);
  const dishesCount = order.lines.reduce((sum, line) => sum + line.qty, 0);
  const delivered = order.stage === 'delivered';

  return (
    <GlassContainer flat padding={16} radius={RADIUS.md} className="mb-[8px]">
      <PressableScale onPress={() => onOpen(order.id)} accessibilityLabel={order.id}>
        <View className="flex-row items-start">
          <View className="h-[48px] w-[48px] items-center justify-center rounded-[16px] bg-sunken">
            <Ionicons name="receipt-outline" size={22} color={colors.ink} />
          </View>

          <View className="mx-[10px] flex-1">
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              className="font-semibold text-[15px] text-ink"
            >
              {order.restaurantName ?? t('orders.notAvailable')}
            </Text>
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              className="mt-[2px] text-[13px] text-muted"
            >
              {`${formatDate(order.placedAt, locale)} · ${t('orders.dishes', {
                count: dishesCount,
              })}`}
            </Text>
            <Text numberOfLines={1} className="mt-[4px] font-semibold text-[14px] text-ink">
              {formatSum(order.total, locale)}
            </Text>
          </View>

          <View
            className={`ml-[8px] rounded-pill px-[8px] py-[3px] ${
              delivered ? 'bg-good-soft' : 'bg-brand-soft'
            }`}
          >
            <Text
              numberOfLines={1}
              className={`font-semibold text-[11px] ${delivered ? 'text-good' : 'text-brand-ink'}`}
            >
              {t(STAGE_LABEL_KEY[order.stage])}
            </Text>
          </View>
        </View>
      </PressableScale>

      <Button
        label={t('orders.reorder')}
        variant="ghost"
        className="mt-[8px]"
        onPress={() => onReorder(order)}
      />
    </GlassContainer>
  );
});

export function OrdersScreen() {
  const { t } = useTranslation();
  const locale = useLocaleStore((state) => state.locale);
  const navigation = useNavigation<OrdersNav>();
  const insets = useSafeAreaInsets();
  const orders = useOrdersStore((state) => state.orders);
  const activeOrderId = useOrdersStore((state) => state.activeOrderId);
  const addLine = useCartStore((state) => state.addLine);
  const clearCart = useCartStore((state) => state.clear);
  const cartRestaurantId = useCartStore((state) => state.restaurantId);
  const reorderLock = useRef(false);
  const now = useNow(60000);

  const activeOrder = orders.find((order) => order.id === activeOrderId);
  const active = activeOrder && activeOrder.stage !== 'delivered' ? activeOrder : undefined;
  const past = orders.filter((order) => order.id !== active?.id);
  const rows = buildRows(past, locale);

  const etaLeft = active
    ? Math.max(1, active.etaMinutes - Math.floor((now - active.placedAt) / 60000))
    : 0;

  const reorder = useCallback(
    (order: Order) => {
      if (reorderLock.current) return;
      reorderLock.current = true;
      const releaseLock = () => {
        reorderLock.current = false;
      };

      type ReorderItem = { dish: Dish; modifierIds: string[]; times: number };
      const items = order.lines
        .map<ReorderItem | null>((line) => {
          const dish = findDish(line.dishId);
          if (!dish) return null;
          // Savatda modifier label'lari saqlanadi — id'lar mock'dan qaytariladi.
          const modifierIds = dish.modifiers
            .filter((modifier) => line.modifiers.includes(modifier.label))
            .map((modifier) => modifier.id);
          return { dish, modifierIds, times: Math.min(line.qty, MAX_LINE_QTY) };
        })
        .filter((item): item is ReorderItem => item !== null);

      if (items.length === 0) {
        errorHaptic();
        alert(
          t('orders.reorderMissingTitle'),
          t('orders.reorderMissingText'),
          [{ text: t('common.ok'), onPress: releaseLock }],
          { onDismiss: releaseLock },
        );
        return;
      }

      // Restoran yopiq bo'lsa savatga qo'shib bo'lmaydi — ochilish vaqtini aytamiz.
      const targetRestaurant = RESTAURANTS.find(
        (restaurant) => restaurant.id === items[0].dish.restaurantId,
      );
      const openState = targetRestaurant
        ? getOpenState(targetRestaurant.schedule, new Date())
        : null;
      if (openState && !openState.open) {
        errorHaptic();
        alert(
          t('hours.closedTitle'),
          nextOpenLabel(openState),
          [{ text: t('common.ok'), onPress: releaseLock }],
          { onDismiss: releaseLock },
        );
        return;
      }

      const addItems = () => {
        for (const item of items) {
          for (let index = 0; index < item.times; index += 1) {
            addLine({ id: item.dish.id, restaurantId: item.dish.restaurantId }, item.modifierIds);
          }
        }
        light();
        alert(
          t('orders.reorderTitle'),
          t('orders.reorderText', { count: items.length }),
          [
            {
              text: t('common.continue'),
              onPress: () => {
                releaseLock();
                navigation.navigate('Checkout');
              },
            },
          ],
          { onDismiss: releaseLock },
        );
      };

      // Savatda boshqa restoran taomlari bo'lsa — avval tasdiq so'raymiz.
      const targetRestaurantId = items[0].dish.restaurantId;
      if (cartRestaurantId && cartRestaurantId !== targetRestaurantId) {
        alert(
          t('restaurant.switchCartTitle'),
          t('restaurant.switchCartText'),
          [
            { text: t('common.cancel'), style: 'cancel', onPress: releaseLock },
            {
              text: t('restaurant.switchCartConfirm'),
              style: 'destructive',
              onPress: () => {
                clearCart();
                addItems();
              },
            },
          ],
          { onDismiss: releaseLock },
        );
        return;
      }

      addItems();
    },
    [addLine, cartRestaurantId, clearCart, navigation, t],
  );

  const openOrder = useCallback(
    (id: string) => {
      navigation.navigate('Tracking', { orderId: id });
    },
    [navigation],
  );

  const clearHistory = () => {
    alert(t('orders.clearTitle'), t('orders.clearText'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('orders.clearAction'),
        style: 'destructive',
        onPress: () => {
          const kept = useOrdersStore
            .getState()
            .orders.filter((order) => order.stage !== 'delivered');
          const stillActive = kept.some((order) => order.id === activeOrderId);
          useOrdersStore.setState({
            orders: kept,
            activeOrderId: stillActive ? activeOrderId : null,
          });
        },
      },
    ]);
  };

  return (
    <View className="flex-1">
      <FlatList overScrollMode="never"
        data={rows}
        keyExtractor={(item) => item.key}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: insets.top + 16,
          // Floating tab bar balandligi 72 + pastki inset + 16 bo'shliq.
          paddingBottom: 88 + Math.max(insets.bottom, 16),
        }}
        ListHeaderComponent={
          <>
            <Text className="mb-[16px] font-bold text-[28px] tracking-[-0.6px] text-ink">{t('nav.orders')}</Text>
            {active ? (
            <GlassContainer tone="accent" padding={16} radius={RADIUS.md} className="mb-[8px]">
              <View className="flex-row items-center justify-between">
                <View className="rounded-pill bg-sunken px-[10px] py-[3px]">
                  <Text numberOfLines={1} className="font-semibold text-[11px] text-ink">
                    {t(STAGE_LABEL_KEY[active.stage])}
                  </Text>
                </View>
                <Text numberOfLines={1} className="ml-[8px] text-[12px] text-muted">
                  {active.id}
                </Text>
              </View>

              <Text numberOfLines={1} className="mt-[8px] font-semibold text-[16px] text-ink">
                {active.restaurantName ?? active.id}
              </Text>
              <Text numberOfLines={1} className="mt-[2px] text-[13px] text-muted">
                {t('status.eta', { min: etaLeft })}
              </Text>

              <Button
                label={t('orders.tracking')}
                className="mt-[12px]"
                onPress={() => navigation.navigate('Tracking', { orderId: active.id })}
              />
            </GlassContainer>
            ) : null}
          </>
        }
        ListEmptyComponent={
          <EmptyState
            icon="receipt-outline"
            title={t('orders.emptyTitle')}
            text={t('orders.emptyText')}
            actionLabel={t('orders.goToMenu')}
            onAction={() => navigation.navigate('Home')}
          />
        }
        ListFooterComponent={
          past.length > 0 ? (
            <Button
              label={t('orders.clearAll')}
              variant="ghost"
              className="mt-[16px]"
              onPress={clearHistory}
            />
          ) : undefined
        }
        renderItem={({ item }) =>
          item.type === 'header' ? (
            <Text className="mb-[8px] mt-[12px] font-semibold text-[13px] text-muted">
              {item.label}
            </Text>
          ) : (
            <OrderRow order={item.order} onOpen={openOrder} onReorder={reorder} />
          )
        }
      />
    </View>
  );
}
