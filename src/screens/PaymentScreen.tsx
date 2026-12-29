import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ScrollView,
  View,
} from 'react-native';
import { Text } from '../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ClosedNotice } from '../components/ClosedNotice';
import { GlassContainer } from '../components/GlassContainer';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { OrderSummary } from '../components/OrderSummary';
import { formatSum } from '../lib/format';
import { success } from '../lib/haptics';
import { useNow } from '../lib/useNow';
import { toOrderLines } from '../lib/orderLines';
import { RESTAURANTS } from '../mock/restaurants';
import type { RootStackParamList } from '../navigation/types';
import { phoneDigitCount, useCheckoutStore } from '../store/checkout';
import {
  selectDeliveryFee,
  selectItemsTotal,
  useCartStore,
} from '../store/cart';
import { useLocaleStore } from '../store/locale';
import { useOrdersStore } from '../store/orders';
import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import { getOpenState } from '../utils/hours';
import { dishUnitPrice } from '../utils/menu';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Payment'>;

export function PaymentScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const locale = useLocaleStore((state) => state.locale);
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const now = useNow(60000);

  const address = useCheckoutStore((state) => state.address);
  const phone = useCheckoutStore((state) => state.phone);
  const comment = useCheckoutStore((state) => state.comment);
  const resetCheckout = useCheckoutStore((state) => state.reset);

  const lines = useCartStore((state) => state.lines);
  const restaurantId = useCartStore((state) => state.restaurantId);
  const clearCart = useCartStore((state) => state.clear);
  const restaurant = restaurantId
    ? (RESTAURANTS.find((item) => item.id === restaurantId) ?? null)
    : null;
  const itemsTotal = useCartStore((state) => selectItemsTotal(state, dishUnitPrice));
  const deliveryFee = useCartStore((state) =>
    selectDeliveryFee(
      state,
      restaurant ? { deliveryFee: restaurant.deliveryFee } : null,
      dishUnitPrice,
    ),
  );
  const total = itemsTotal + deliveryFee;
  const openState = restaurant ? getOpenState(restaurant.schedule, new Date(now)) : null;
  const closedNow = openState != null && !openState.open;

  const placeOrder = useOrdersStore((state) => state.placeOrder);

  const [loading, setLoading] = useState(false);
  const locked = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Ekrandan chiqib ketilsa — kutilayotgan to'lov bekor qilinadi (buyurtma yaratilmaydi).
  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  const canConfirm = !closedNow && address.trim().length >= 5 && phoneDigitCount(phone) === 9;

  const confirm = () => {
    if (!canConfirm || locked.current || lines.length === 0) return;
    // Restoran shu daqiqada yopilgan bo'lsa buyurtma yaratilmaydi.
    if (restaurant && !getOpenState(restaurant.schedule, new Date()).open) return;
    locked.current = true;
    setLoading(true);

    // Demo: haqiqiy to'lov so'rovi yo'q, faqat 600 ms kutish.
    timerRef.current = setTimeout(() => {
      const orderId = placeOrder({
        lines: toOrderLines(lines),
        itemsTotal,
        deliveryFee,
        total,
        address,
        phone,
        comment,
        payMethod: 'cash',
        cardLast4: '',
      });
      clearCart();
      resetCheckout();
      success();
      navigation.replace('Confirmation', { orderId });
    }, 600);
  };

  if (!loading && lines.length === 0) {
    return (
      <View className="flex-1 justify-center">
        <EmptyState
          icon="cart-outline"
          title={t('checkout.emptyTitle')}
          text={t('checkout.emptyText')}
          actionLabel={t('checkout.backToMenu')}
          onAction={() => navigation.popToTop()}
        />
      </View>
    );
  }


  return (
    <View className="flex-1">
      <ScrollView overScrollMode="never"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: 150 + insets.bottom,
        }}
      >
        <Text className="mt-[4px] font-bold text-[20px] text-ink">
          {t('payment.method')}
        </Text>

        <View style={{ marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }}>
          <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="cash-outline" size={25} color={colors.brandInk} />
          </View>
          <View className="flex-1">
            <Text className="font-bold text-[17px] text-ink">{t('payment.cash')}</Text>
            <Text className="mt-[4px] text-[13px] text-muted">{t('payment.cashHint')}</Text>
          </View>
          <Ionicons name="checkmark-circle" size={24} color={colors.good} />
        </View>

        <View className="mt-[16px]">
          <OrderSummary
            itemsTotal={itemsTotal}
            deliveryFee={deliveryFee}
            total={total}
            showTotal={false}
          />
        </View>
      </ScrollView>

      <View
        className="absolute left-0 right-0 px-[16px]"
        style={{ bottom: Math.max(insets.bottom, 16) }}
      >
        <GlassContainer tone="strong" radius={RADIUS.lg} padding={16} shadow blur={40}>
          {openState && closedNow ? (
            <ClosedNotice state={openState} style={{ marginBottom: 14 }} />
          ) : null}
          <View className="mb-[16px] flex-row items-center justify-between">
            <Text className="text-[13px] text-muted">{t('common.total')}</Text>
            <Text className="font-bold text-[18px] text-ink">{formatSum(total, locale)}</Text>
          </View>
          <Button
            label={t('payment.confirm')}
            size="lg"
            loading={loading}
            disabled={!canConfirm}
            onPress={confirm}
          />
        </GlassContainer>
      </View>
    </View>
  );
}
