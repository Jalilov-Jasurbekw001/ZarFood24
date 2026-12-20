import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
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
import { useCheckoutStore, type PayMethod } from '../store/checkout';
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

type Method = {
  id: PayMethod;
  title: string;
  hint: string;
  icon: 'cash-outline' | 'card-outline';
};

function formatCardNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiry(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

export function PaymentScreen() {
  const { t } = useTranslation();
  const { colors, glass } = useTheme();
  const locale = useLocaleStore((state) => state.locale);
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const now = useNow(60000);

  const methods: Method[] = [
    { id: 'cash', title: t('payment.cash'), hint: t('payment.cashHint'), icon: 'cash-outline' },
    { id: 'card', title: t('payment.card'), hint: t('payment.cardHint'), icon: 'card-outline' },
  ];

  const address = useCheckoutStore((state) => state.address);
  const phone = useCheckoutStore((state) => state.phone);
  const comment = useCheckoutStore((state) => state.comment);
  const payMethod = useCheckoutStore((state) => state.payMethod);
  const setPayMethod = useCheckoutStore((state) => state.setPayMethod);
  const setCardLast4 = useCheckoutStore((state) => state.setCardLast4);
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

  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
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

  const cardDigits = cardNumber.replace(/\D/g, '');
  const cardOk = cardDigits.length === 16;
  const expiryOk = /^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry);
  const canConfirm = (payMethod === 'cash' || (cardOk && expiryOk)) && !closedNow;

  const confirm = () => {
    if (!canConfirm || locked.current || lines.length === 0) return;
    // Restoran shu daqiqada yopilgan bo'lsa buyurtma yaratilmaydi.
    if (restaurant && !getOpenState(restaurant.schedule, new Date()).open) return;
    locked.current = true;
    setLoading(true);

    const cardLast4 = payMethod === 'card' ? cardDigits.slice(-4) : '';
    setCardLast4(cardLast4);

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
        payMethod,
        cardLast4,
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
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
    >
      <ScrollView overScrollMode="never"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: 150 + insets.bottom,
        }}
      >
        <Text className="mt-[4px] font-semibold text-[16px] text-ink">
          {t('payment.method')}
        </Text>

        {methods.map((method) => {
          const selected = payMethod === method.id;
          return (
            <Pressable
              key={method.id}
              onPress={() => setPayMethod(method.id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              aria-checked={selected}
              className="mt-[10px] flex-row items-center rounded-card px-[14px] py-[12px]"
              style={{
                minHeight: 60,
                backgroundColor: selected ? colors.brandSoft : glass.bg,
                borderWidth: 1,
                borderColor: selected ? colors.brand : glass.border,
              }}
            >
              <Ionicons name={method.icon} size={22} color={colors.ink} />
              <View className="mx-[12px] flex-1">
                <Text className="font-semibold text-[15px] text-ink">{method.title}</Text>
                <Text className="mt-[2px] text-[12px] text-muted">{method.hint}</Text>
              </View>
              {selected ? (
                <Ionicons name="checkmark-circle" size={22} color={colors.brand} />
              ) : (
                <View className="h-[22px] w-[22px] rounded-pill border border-line" />
              )}
            </Pressable>
          );
        })}

        {payMethod === 'card' ? (
          <View
            className="mt-[12px] rounded-card px-[14px] py-[12px]"
            style={{
              backgroundColor: glass.bg,
              borderWidth: 1,
              borderColor: glass.border,
            }}
          >
            <Text className="font-semibold text-[13px] text-muted">
              {t('payment.cardNumber')}
            </Text>
            <TextInput underlineColorAndroid="transparent"
              value={cardNumber}
              onChangeText={(text) => setCardNumber(formatCardNumber(text))}
              accessibilityLabel={t('payment.cardNumber')}
              placeholder={t('payment.cardNumberPlaceholder')}
              placeholderTextColor={colors.muted}
              selectionColor={colors.brand}
              cursorColor={colors.brand}
              keyboardType="number-pad"
              maxLength={19}
              className="mt-[4px] min-h-[44px] text-[15px] text-ink"
              style={{
                fontFamily: 'Inter_400Regular',
                backgroundColor: colors.sunken,
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
              }}
            />
            {cardNumber.length > 0 && !cardOk ? (
              <Text numberOfLines={2} className="mt-[2px] text-[12px] text-bad">
                {t('payment.cardNumberError')}
              </Text>
            ) : null}

            <Text className="mt-[8px] font-semibold text-[13px] text-muted">
              {t('payment.expiry')}
            </Text>
            <TextInput underlineColorAndroid="transparent"
              value={expiry}
              onChangeText={(text) => setExpiry(formatExpiry(text))}
              accessibilityLabel={t('payment.expiry')}
              placeholder={t('payment.expiryPlaceholder')}
              placeholderTextColor={colors.muted}
              selectionColor={colors.brand}
              cursorColor={colors.brand}
              keyboardType="number-pad"
              maxLength={5}
              className="mt-[4px] min-h-[44px] text-[15px] text-ink"
              style={{
                fontFamily: 'Inter_400Regular',
                backgroundColor: colors.sunken,
                borderRadius: 12,
                paddingHorizontal: 12,
                paddingVertical: 10,
              }}
            />
            {expiry.length >= 5 && !expiryOk ? (
              <Text numberOfLines={2} className="mt-[2px] text-[12px] text-bad">
                {t('payment.expiryError')}
              </Text>
            ) : null}

            <Text className="mt-[10px] text-[11px] leading-[16px] text-muted">
              {t('payment.demo')}
            </Text>
          </View>
        ) : null}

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
    </KeyboardAvoidingView>
  );
}
