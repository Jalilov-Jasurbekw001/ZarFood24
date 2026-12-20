import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { Text } from '../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ClosedNotice } from '../components/ClosedNotice';
import { EmptyState } from '../components/EmptyState';
import { GlassCard, GlassContainer } from '../components/GlassContainer';
import { OrderSummary } from '../components/OrderSummary';
import { Button } from '../components/Button';
import { formatSum } from '../lib/format';
import { useNow } from '../lib/useNow';
import { RESTAURANTS } from '../mock/restaurants';
import type { RootStackParamList } from '../navigation/types';
import {
  formatPhoneInput,
  phoneDigitCount,
  useCheckoutStore,
} from '../store/checkout';
import {
  selectDeliveryFee,
  selectItemsTotal,
  useCartStore,
} from '../store/cart';
import { useLocaleStore } from '../store/locale';
import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import { getOpenState } from '../utils/hours';
import { dishUnitPrice } from '../utils/menu';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Checkout'>;

function FieldCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <GlassCard padding={16} style={{ marginTop: 16 }}>
      <Text className="font-semibold text-[13px] text-muted">{title}</Text>
      <View className="mt-[8px]">{children}</View>
    </GlassCard>
  );
}

export function CheckoutScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const locale = useLocaleStore((state) => state.locale);
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const now = useNow(60000);

  const address = useCheckoutStore((state) => state.address);
  const phone = useCheckoutStore((state) => state.phone);
  const comment = useCheckoutStore((state) => state.comment);
  const setAddress = useCheckoutStore((state) => state.setAddress);
  const setPhone = useCheckoutStore((state) => state.setPhone);
  const setComment = useCheckoutStore((state) => state.setComment);

  const [addressTouched, setAddressTouched] = useState(false);
  const [phoneTouched, setPhoneTouched] = useState(false);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const fieldOffsets = useRef<{ phone: number; comment: number }>({
    phone: 0,
    comment: 0,
  });

  const scrollToField = (key: 'phone' | 'comment') => {
    scrollRef.current?.scrollTo({
      y: Math.max(0, fieldOffsets.current[key] - 40),
      animated: true,
    });
  };

  const lines = useCartStore((state) => state.lines);
  const restaurantId = useCartStore((state) => state.restaurantId);
  const cartCount = lines.reduce((sum, line) => sum + line.qty, 0);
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

  const addressInvalid = address.trim().length < 5;
  const phoneInvalid = phoneDigitCount(phone) < 9;
  const canContinue = !addressInvalid && !phoneInvalid && !closedNow;

  if (cartCount === 0) {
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
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: 160 + insets.bottom,
        }}
      >
        <FieldCard title={t('checkout.address')}>
          <TextInput underlineColorAndroid="transparent"
            value={address}
            onChangeText={(text) => {
              setAddress(text);
              if (!addressTouched) setAddressTouched(true);
            }}
            onBlur={() => setAddressTouched(true)}
            accessibilityLabel={t('checkout.address')}
            placeholder={t('checkout.addressPlaceholder')}
            placeholderTextColor={colors.muted}
            selectionColor={colors.brand}
            cursorColor={colors.brand}
            multiline
            numberOfLines={2}
            textAlignVertical="top"
            className="min-h-[56px] text-[15px] text-ink"
            style={{
              fontFamily: 'Inter_400Regular',
              backgroundColor: colors.sunken,
              borderRadius: 12,
              paddingHorizontal: 12,
              paddingVertical: 10,
            }}
          />
          {addressTouched && addressInvalid ? (
            <Text numberOfLines={2} className="mt-[8px] text-[12px] text-bad">
              {t('checkout.addressError')}
            </Text>
          ) : null}
        </FieldCard>

        <View
          onLayout={(event) => {
            fieldOffsets.current.phone = event.nativeEvent.layout.y;
          }}
        >
        <FieldCard title={t('checkout.phone')}>
          <TextInput underlineColorAndroid="transparent"
            value={phone}
            onChangeText={(text) => {
              setPhone(formatPhoneInput(text));
              if (!phoneTouched) setPhoneTouched(true);
            }}
            onFocus={() => scrollToField('phone')}
            onBlur={() => setPhoneTouched(true)}
            accessibilityLabel={t('checkout.phone')}
            placeholder={t('checkout.phonePlaceholder')}
            placeholderTextColor={colors.muted}
            selectionColor={colors.brand}
            cursorColor={colors.brand}
            keyboardType="phone-pad"
            maxLength={17}
            className="min-h-[48px] text-[15px] text-ink"
            style={{
              fontFamily: 'Inter_400Regular',
              backgroundColor: colors.sunken,
              borderRadius: 12,
              paddingHorizontal: 12,
              paddingVertical: 10,
            }}
          />
          {phoneTouched && phoneInvalid ? (
            <Text numberOfLines={2} className="mt-[8px] text-[12px] text-bad">
              {t('checkout.phoneError')}
            </Text>
          ) : null}
        </FieldCard>
        </View>

        <View
          onLayout={(event) => {
            fieldOffsets.current.comment = event.nativeEvent.layout.y;
          }}
        >
        <FieldCard title={t('checkout.comment')}>
          <TextInput underlineColorAndroid="transparent"
            value={comment}
            onChangeText={setComment}
            onFocus={() => scrollToField('comment')}
            accessibilityLabel={t('checkout.comment')}
            placeholder={t('checkout.commentPlaceholder')}
            placeholderTextColor={colors.muted}
            selectionColor={colors.brand}
            cursorColor={colors.brand}
            maxLength={140}
            multiline
            textAlignVertical="top"
            className="min-h-[48px] text-[15px] text-ink"
            style={{
              fontFamily: 'Inter_400Regular',
              backgroundColor: colors.sunken,
              borderRadius: 12,
              paddingHorizontal: 12,
              paddingVertical: 10,
            }}
          />
          <Text className="mt-[8px] text-right text-[11px] text-muted">
            {comment.length}/140
          </Text>
        </FieldCard>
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
            label={t('checkout.pay')}
            size="lg"
            disabled={!canContinue}
            onPress={() => {
              if (restaurant && !getOpenState(restaurant.schedule, new Date()).open) return;
              navigation.navigate('Payment');
            }}
          />
        </GlassContainer>
      </View>
    </KeyboardAvoidingView>
  );
}
