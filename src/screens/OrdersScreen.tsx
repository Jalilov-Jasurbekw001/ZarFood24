import { Ionicons } from '@expo/vector-icons';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { memo, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '../components/EmptyState';
import { GlassContainer } from '../components/GlassContainer';
import { PressableScale } from '../components/PressableScale';
import { formatDate, formatSum } from '../lib/format';
import { error as errorHaptic, light } from '../lib/haptics';
import { STAGE_LABEL_KEY } from '../lib/orderStatus';
import type { RootStackParamList, TabParamList } from '../navigation/types';
import { MAX_LINE_QTY, useCartStore } from '../store/cart';
import { useLocaleStore, type Locale } from '../store/locale';
import { useOrdersStore, type Order } from '../store/orders';
import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import { dayLabel } from '../utils/date';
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
        <View className="flex-row items-center">
          <View className="h-[48px] w-[48px] items-center justify-center rounded-[12px] bg-sunken">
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
              numberOfLines={2}
              ellipsizeMode="tail"
              className="mt-[2px] text-[13px] text-muted"
            >
              {`${formatDate(order.placedAt, locale)} · ${t('orders.dishes', {
                count: dishesCount,
              })} · ${formatSum(order.total, locale)}`}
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

      <Pressable
        onPress={() => onReorder(order)}
        accessibilityRole="button"
        accessibilityLabel={t('orders.reorder')}
        className="mt-[10px] h-[44px] items-center justify-center rounded-btn border border-brand"
      >
        <Text numberOfLines={2} className="font-semibold text-[13px] text-brand-ink">
          {t('orders.reorder')}
        </Text>
      </Pressable>
    </GlassContainer>
  );
});

export function OrdersScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const locale = useLocaleStore((state) => state.locale);
  const navigation = useNavigation<OrdersNav>();
  const insets = useSafeAreaInsets();
  const orders = useOrdersStore((state) => state.orders);
  const activeOrderId = useOrdersStore((state) => state.activeOrderId);
  const addLine = useCartStore((state) => state.addLine);
  const reorderLock = useRef(false);

  const activeOrder = orders.find((order) => order.id === activeOrderId);
  const active = activeOrder && activeOrder.stage !== 'delivered' ? activeOrder : undefined;
  const past = orders.filter((order) => order.id !== active?.id);
  const rows = buildRows(past, locale);

  const etaLeft = active
    ? Math.max(1, active.etaMinutes - Math.floor((Date.now() - active.placedAt) / 60000))
    : 0;

  const reorder = useCallback(
    (order: Order) => {
      if (reorderLock.current) return;
      reorderLock.current = true;

      let added = 0;
      for (const line of order.lines) {
        const dish = findDish(line.dishId);
        if (!dish) continue;
        // Savatda modifier label'lari saqlanadi — id'lar mock'dan qaytariladi.
        const modifierIds = dish.modifiers
          .filter((modifier) => line.modifiers.includes(modifier.label))
          .map((modifier) => modifier.id);
        const times = Math.min(line.qty, MAX_LINE_QTY);
        for (let index = 0; index < times; index += 1) {
          addLine({ id: dish.id, restaurantId: dish.restaurantId }, modifierIds);
        }
        added += 1;
      }

      if (added > 0) {
        light();
        Alert.alert(t('orders.reorderTitle'), t('orders.reorderText', { count: added }), [
          {
            text: t('common.continue'),
            onPress: () => {
              reorderLock.current = false;
              navigation.navigate('Checkout');
            },
          },
        ]);
      } else {
        errorHaptic();
        Alert.alert(t('orders.reorderMissingTitle'), t('orders.reorderMissingText'), [
          {
            text: t('common.ok'),
            onPress: () => {
              reorderLock.current = false;
            },
          },
        ]);
      }
    },
    [addLine, navigation],
  );

  const openOrder = useCallback(
    (id: string) => {
      navigation.navigate('Tracking', { orderId: id });
    },
    [navigation],
  );

  const clearHistory = () => {
    Alert.alert(t('orders.clearTitle'), t('orders.clearText'), [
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
          paddingBottom: 112,
        }}
        ListHeaderComponent={
          <>
            <Text className="mb-[16px] font-bold text-[24px] text-ink">{t('nav.orders')}</Text>
            {active ? (
            <GlassContainer tone="accent" padding={16} radius={RADIUS.md} className="mb-[8px]">
              <View className="flex-row items-center">
                <View className="mr-[10px] flex-1">
                  <View className="self-start rounded-pill bg-sunken px-[10px] py-[3px]">
                    <Text
                      numberOfLines={1}
                      className="font-semibold text-[11px] text-ink"
                    >
                      {t(STAGE_LABEL_KEY[active.stage])}
                    </Text>
                  </View>
                  <Text
                    numberOfLines={1}
                    className="mt-[6px] font-semibold text-[15px] text-ink"
                  >
                    {active.id}
                  </Text>
                  <Text numberOfLines={1} className="mt-[2px] text-[13px] text-muted">
                    {t('status.eta', { min: etaLeft })}
                  </Text>
                </View>
                <Pressable
                  onPress={() => navigation.navigate('Tracking', { orderId: active.id })}
                  accessibilityRole="button"
                  accessibilityLabel={t('orders.tracking')}
                  className="h-[48px] items-center justify-center rounded-btn bg-brand px-[14px]"
                >
                  <Text
                    numberOfLines={1}
                    className="font-semibold text-[13px]"
                    style={{ color: colors.onBrand }}
                  >
                    {t('orders.tracking')}
                  </Text>
                </Pressable>
              </View>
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
            <Pressable
              onPress={clearHistory}
              accessibilityRole="button"
              accessibilityLabel={t('orders.clearAll')}
              className="mt-[16px] h-[48px] items-center justify-center rounded-btn border border-line"
            >
              <Text numberOfLines={2} className="font-semibold text-[14px] text-brand-ink">
                {t('orders.clearAll')}
              </Text>
            </Pressable>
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
