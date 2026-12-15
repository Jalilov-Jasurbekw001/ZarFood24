import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatSum } from '../lib/format';
import { RESTAURANTS } from '../mock/restaurants';
import type { RootStackParamList } from '../navigation/types';
import {
  FREE_DELIVERY_FROM,
  selectDeliveryFee,
  selectItemsTotal,
  useCartStore,
} from '../store/cart';
import { useLocaleStore } from '../store/locale';
import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import { dishUnitPrice, findDish, modifierLabels } from '../utils/menu';
import { Button } from './Button';
import { GlassCard, GlassContainer, ModalScope } from './GlassContainer';
import { QtyStepper } from './QtyStepper';
import { RemoteImage } from './RemoteImage';

type Props = {
  open: boolean;
  onClose: () => void;
};

const DURATION = 220;
/** Sarlavha + progress + pastki panel uchun ajratilgan joy (px). */
const LIST_SPACE = 392;

const styles = StyleSheet.create({
  /** Kichik ghost tugma ("Tozalash"). */
  clearBtn: {
    height: 32,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  /** Bepul yetkazish progressi: neon-orange glow. */
  track: {
    marginTop: 8,
    height: 8,
    flexDirection: 'row',
    borderRadius: RADIUS.pill,
  },
  fill: {
    height: 8,
    borderRadius: RADIUS.pill,
    shadowColor: '#FF7A00',
    shadowOpacity: 0.9,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
});

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="mt-[8px] flex-row items-center justify-between">
      <Text className="text-[13px] text-muted">{label}</Text>
      <Text className="text-[13px] font-medium text-ink">{value}</Text>
    </View>
  );
}

export function CartDrawer({ open, onClose }: Props) {
  const { t } = useTranslation();
  const { colors, glass } = useTheme();
  const locale = useLocaleStore((state) => state.locale);
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  const translateY = useSharedValue(height);
  const backdrop = useSharedValue(0);
  const [mounted, setMounted] = useState(false);

  const lines = useCartStore((state) => state.lines);
  const restaurantId = useCartStore((state) => state.restaurantId);
  const setQty = useCartStore((state) => state.setQty);
  const removeLine = useCartStore((state) => state.removeLine);
  const clear = useCartStore((state) => state.clear);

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
  /** Bepul yetkazishgacha qolgan qism (faqat ko'rinish uchun). */
  const freeDeliveryProgress = Math.min(1, itemsTotal / FREE_DELIVERY_FROM);
  const freeDeliveryRemaining = Math.max(0, FREE_DELIVERY_FROM - itemsTotal);

  useEffect(() => {
    if (open) {
      setMounted(true);
      translateY.value = height;
      translateY.value = withTiming(0, { duration: DURATION });
      backdrop.value = withTiming(0.45, { duration: DURATION });
    } else {
      translateY.value = withTiming(height, { duration: DURATION });
      backdrop.value = withTiming(0, { duration: DURATION }, (finished) => {
        if (finished) runOnJS(setMounted)(false);
      });
    }
  }, [open, height, translateY, backdrop]);

  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.value }));

  const confirmClear = () => {
    Alert.alert(t('cart.clearTitle'), t('cart.clearText'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.clear'), style: 'destructive', onPress: clear },
    ]);
  };

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <ModalScope>
        <View className="flex-1 justify-end">
        <Animated.View
          style={[backdropStyle, { backgroundColor: glass.scrim }]}
          className="absolute bottom-0 left-0 right-0 top-0"
        >
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
            className="flex-1"
          />
        </Animated.View>

        <Animated.View style={[{ maxHeight: '88%' }, panelStyle]}>
          <GlassContainer tone="strong" edge="top" radius={RADIUS.xl} padding={0} blur={48} shadow>
            <View
              className="mt-[8px] h-[4px] w-[40px] self-center rounded-pill"
              style={{ backgroundColor: glass.borderStrong }}
            />

            <View className="flex-row items-center justify-between px-[16px] pb-[8px] pt-[16px]">
              <Text className="font-bold text-[20px] text-ink">{t('cart.title')}</Text>
              {lines.length > 0 ? (
                <Pressable
                  onPress={confirmClear}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t('cart.clearTitle')}
                  style={[styles.clearBtn, { borderColor: glass.border }]}
                >
                  <Ionicons name="trash-outline" size={12} color={colors.brandInk} />
                  <Text className="ml-[4px] font-medium text-[12px] text-brand-ink">
                    {t('common.clear')}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {lines.length === 0 ? (
              <View className="items-center px-[16px] pb-[24px] pt-[8px]">
                <Ionicons name="cart-outline" size={36} color={colors.muted} />
                <Text className="mt-[16px] font-semibold text-[16px] text-ink">
                  {t('cart.empty')}
                </Text>
                <Text className="mt-[8px] text-center text-[13px] text-muted">
                  {t('cart.emptyText')}
                </Text>
                <Button
                  label={t('cart.viewMenu')}
                  onPress={onClose}
                  className="mt-[16px] px-[24px]"
                />
              </View>
            ) : (
              <>
                <View className="px-[16px] pb-[8px]">
                  <GlassContainer padding={16} radius={RADIUS.lg}>
                    <View className="flex-row items-center">
                      <Ionicons name="bicycle" size={16} color={colors.brand} />
                      <Text numberOfLines={2} className="ml-[8px] flex-1 text-[12px] text-ink">
                        {freeDeliveryRemaining > 0
                          ? t('cart.freeDeliveryProgress', {
                              amount: formatSum(freeDeliveryRemaining, locale),
                            })
                          : t('cart.freeDeliveryReached')}
                      </Text>
                    </View>

                    <View style={styles.track}>
                      {freeDeliveryProgress > 0 ? (
                        <View
                          style={[
                            styles.fill,
                            { flex: freeDeliveryProgress, backgroundColor: colors.brand },
                          ]}
                        />
                      ) : null}
                      <View style={{ flex: 1 - freeDeliveryProgress }} />
                    </View>
                  </GlassContainer>
                </View>

                <ScrollView overScrollMode="never"
                  showsVerticalScrollIndicator={false}
                  style={{ maxHeight: Math.max(120, height * 0.88 - LIST_SPACE) }}
                  contentContainerStyle={{
                    paddingHorizontal: 16,
                    paddingBottom: 16,
                  }}
                >
                  {lines.map((line) => {
                    const dish = findDish(line.dishId);
                    if (!dish) return null;
                    const modifiers = modifierLabels(line.dishId, line.modifierIds);
                    const lineTotal =
                      dishUnitPrice(line.dishId, line.modifierIds) * line.qty;

                    return (
                      <View key={line.lineId} className="mt-[8px]">
                        <GlassContainer padding={8} radius={RADIUS.lg}>
                          <View className="flex-row items-start">
                            <RemoteImage
                              uri={dish.image}
                              style={{ width: 64, height: 64, borderRadius: RADIUS.md }}
                              iconSize={20}
                              transition={120}
                            />
                            <View className="ml-[16px] flex-1">
                              <View className="flex-row items-start">
                                <Text
                                  numberOfLines={2}
                                  ellipsizeMode="tail"
                                  className="flex-1 pr-[8px] font-semibold text-[15px] text-ink"
                                >
                                  {dish.name}
                                </Text>
                                <Pressable
                                  onPress={() => removeLine(line.lineId)}
                                  hitSlop={8}
                                  accessibilityRole="button"
                                  accessibilityLabel={`${dish.name} ${t('cart.remove')}`}
                                  className="h-[24px] w-[24px] items-center justify-center"
                                >
                                  <Ionicons name="trash-outline" size={15} color={colors.muted} />
                                </Pressable>
                              </View>
                              {modifiers ? (
                                <Text
                                  numberOfLines={1}
                                  ellipsizeMode="tail"
                                  className="mt-[4px] text-[11px] text-muted"
                                >
                                  {modifiers}
                                </Text>
                              ) : null}
                              <View className="mt-[8px] flex-row items-center justify-between">
                                <Text className="font-semibold text-[14px]" style={{ color: colors.brand }}>
                                  {formatSum(lineTotal, locale)}
                                </Text>
                                <QtyStepper
                                  size={32}
                                  value={line.qty}
                                  onMinus={() => setQty(line.lineId, line.qty - 1)}
                                  onPlus={() => setQty(line.lineId, line.qty + 1)}
                                />
                              </View>
                            </View>
                          </View>
                        </GlassContainer>
                      </View>
                    );
                  })}
                </ScrollView>

                <View
                  className="px-[16px] pt-[8px]"
                  style={{ paddingBottom: Math.max(insets.bottom, 16) }}
                >
                  <GlassCard tone="strong" padding={16} radius={RADIUS.lg} shadow>
                    <SummaryRow label={t('cart.items')} value={formatSum(itemsTotal, locale)} />
                    <SummaryRow
                      label={t('cart.delivery')}
                      value={deliveryFee === 0 ? t('cart.free') : formatSum(deliveryFee, locale)}
                    />
                    <View
                      className="my-[8px] h-[1px]"
                      style={{ backgroundColor: glass.border }}
                    />
                    <View className="flex-row items-end justify-between">
                      <Text className="text-[12px] text-muted">{t('common.total')}</Text>
                      <Text className="font-bold text-[22px]" style={{ color: colors.brand }}>
                        {formatSum(total, locale)}
                      </Text>
                    </View>

                    <Button
                      label={t('cart.order')}
                      size="lg"
                      className="mt-[16px]"
                      disabled={lines.length === 0}
                      onPress={() => {
                        onClose();
                        navigation.navigate('Checkout');
                      }}
                    />

                    <View className="mt-[8px] flex-row items-center justify-center">
                      <Ionicons name="lock-closed" size={12} color={colors.muted} />
                      <Text className="ml-[4px] text-[11px] text-muted">{t('cart.secure')}</Text>
                    </View>
                  </GlassCard>
                </View>
              </>
            )}
          </GlassContainer>
        </Animated.View>
        </View>
      </ModalScope>
    </Modal>
  );
}
