import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Text } from './Text';
import Animated, {
  runOnJS,
  runOnUI,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { alert } from '../lib/alert';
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
import { GlassContainer, ModalScope } from './GlassContainer';
import { QtyStepper } from './QtyStepper';
import { RemoteImage } from './RemoteImage';

type Props = {
  open: boolean;
  onClose: () => void;
};

const DURATION = 220;
/** Pastga shu masofadan ko'p surilsa savat yopiladi. */
const CLOSE_DISTANCE = 120;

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
  /** Panel o'rami: tashqi bosish Pressable'iga yo'l bermaslik uchun. */
  panelWrap: {
    maxHeight: '88%',
  },
  /** Bepul yetkazish progressi. */
  track: {
    marginTop: 8,
    height: 8,
    flexDirection: 'row',
    overflow: 'hidden',
    borderRadius: RADIUS.pill,
  },
  fill: {
    height: 8,
    borderRadius: RADIUS.pill,
  },
});

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between py-[6px]">
      <Text className="text-[13px] text-muted">{label}</Text>
      <Text className="text-[13px] font-medium text-ink">{value}</Text>
    </View>
  );
}

export function CartDrawer({ open, onClose }: Props) {
  const { t } = useTranslation();
  const { colors, glass, resolved } = useTheme();
  const locale = useLocaleStore((state) => state.locale);
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  const translateY = useSharedValue(height);
  const backdrop = useSharedValue(0);
  const [mounted, setMounted] = useState(false);

  // Ochilganda modalni ko'rsatamiz; yopilganda animatsiya tugagach effekt o'chiradi.
  if (open && !mounted) {
    setMounted(true);
  }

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
  const itemCount = lines.reduce((sum, line) => sum + line.qty, 0);
  /** Bepul yetkazishgacha qolgan qism (faqat ko'rinish uchun). */
  const freeDeliveryProgress = Math.min(1, itemsTotal / FREE_DELIVERY_FROM);
  const freeDeliveryRemaining = Math.max(0, FREE_DELIVERY_FROM - itemsTotal);

  useEffect(() => {
    if (open) {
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

  /** Ushlagichdan pastga surish (swipe) — savatni yopadi. */
  const dragStart = useSharedValue(0);
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
          gesture.dy > 6 && Math.abs(gesture.dy) > Math.abs(gesture.dx),
        onPanResponderGrant: () => {
          runOnUI(() => {
            'worklet';
            dragStart.value = translateY.value;
          })();
        },
        onPanResponderMove: (_, gesture) => {
          runOnUI((deltaY: number) => {
            'worklet';
            const next = Math.max(0, dragStart.value + deltaY);
            translateY.value = next;
            backdrop.value = 0.45 * Math.max(0, 1 - next / 320);
          })(gesture.dy);
        },
        onPanResponderRelease: (_, gesture) => {
          runOnUI((velocityY: number) => {
            'worklet';
            if (translateY.value > CLOSE_DISTANCE || velocityY > 0.8) {
              runOnJS(onClose)();
              return;
            }
            translateY.value = withTiming(0, { duration: DURATION });
            backdrop.value = withTiming(0.45, { duration: DURATION });
          })(gesture.vy);
        },
        onPanResponderTerminate: () => {
          runOnUI(() => {
            'worklet';
            translateY.value = withTiming(0, { duration: DURATION });
            backdrop.value = withTiming(0.45, { duration: DURATION });
          })();
        },
      }),
    [onClose, translateY, backdrop, dragStart],
  );

  const confirmClear = () => {
    alert(t('cart.clearTitle'), t('cart.clearText'), [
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
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, backdropStyle, { backgroundColor: glass.scrim }]}
        />

        {/* Panel tashqarisiga bosilsa savat yopiladi. */}
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          style={StyleSheet.absoluteFill}
        />

        {/* Panel o'zi bosishni ushlab qoladi — tashqi Pressable'ga o'tmaydi. */}
        <Animated.View style={[styles.panelWrap, panelStyle]}>
          <GlassContainer
            tone="strong"
            edge="top"
            radius={RADIUS.xl}
            padding={0}
            blur={48}
            shadow
            shrink
            tint={resolved === 'dark' ? 'rgba(8, 12, 24, 0.72)' : 'rgba(255, 255, 255, 0.6)'}
          >
            {/* Ushlagich: pastga tortilsa savat yopiladi. */}
            <View {...panResponder.panHandlers} className="items-center pb-[4px] pt-[12px]">
              <View
                className="h-[4px] w-[40px] rounded-pill"
                style={{ backgroundColor: glass.borderStrong }}
              />
            </View>

            <View className="flex-row items-center justify-between px-[16px] pb-[8px] pt-[8px]">
              <View className="flex-row items-baseline">
                <Text className="font-bold text-[20px] text-ink">{t('cart.title')}</Text>
                {itemCount > 0 ? (
                  <Text className="ml-[8px] text-[13px] text-muted">{itemCount}</Text>
                ) : null}
              </View>
              <View className="flex-row items-center">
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
                <Pressable
                  onPress={onClose}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t('common.close')}
                  className="ml-[8px] h-[32px] w-[32px] items-center justify-center rounded-pill"
                  style={{ borderWidth: 1, borderColor: glass.border }}
                >
                  <Ionicons name="close" size={16} color={colors.ink} />
                </Pressable>
              </View>
            </View>

            {lines.length === 0 ? (
              <View className="items-center px-[16px] pb-[32px] pt-[8px]">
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
                  <GlassContainer flat padding={16} radius={RADIUS.md}>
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

                    <View
                      style={[styles.track, { backgroundColor: glass.border }]}
                    >
                      <View
                        style={[
                          styles.fill,
                          { flex: freeDeliveryProgress, backgroundColor: colors.brand },
                        ]}
                      />
                      <View style={{ flex: 1 - freeDeliveryProgress }} />
                    </View>
                  </GlassContainer>
                </View>

                <ScrollView overScrollMode="never"
                  showsVerticalScrollIndicator={false}
                  style={{ flexGrow: 0, flexShrink: 1 }}
                  contentContainerStyle={{
                    paddingHorizontal: 16,
                    paddingTop: 4,
                    paddingBottom: 8,
                  }}
                >
                  {lines.map((line) => {
                    const dish = findDish(line.dishId);
                    if (!dish) return null;
                    const modifiers = modifierLabels(line.dishId, line.modifierIds);
                    const lineTotal =
                      dishUnitPrice(line.dishId, line.modifierIds) * line.qty;

                    return (
                      <View key={line.lineId} className="mb-[8px]">
                        <GlassContainer flat padding={8} radius={RADIUS.md}>
                          <View className="flex-row items-start">
                            <RemoteImage
                              uri={dish.image}
                              style={{ width: 56, height: 56, borderRadius: RADIUS.sm }}
                              iconSize={18}
                              transition={120}
                            />
                            <View className="ml-[12px] flex-1">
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
                                  hitSlop={10}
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
                                  className="mt-[2px] text-[11px] text-muted"
                                >
                                  {modifiers}
                                </Text>
                              ) : null}
                              <View className="mt-[8px] flex-row items-center justify-between">
                                <Text
                                  className="font-semibold text-[14px]"
                                  style={{ color: colors.brandInk }}
                                >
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
                  <View
                    className="h-[1px] w-full"
                    style={{ backgroundColor: glass.border }}
                  />
                  <View className="mt-[8px]">
                    <SummaryRow label={t('cart.items')} value={formatSum(itemsTotal, locale)} />
                    <SummaryRow
                      label={t('cart.delivery')}
                      value={deliveryFee === 0 ? t('cart.free') : formatSum(deliveryFee, locale)}
                    />
                  </View>
                  <View
                    className="my-[8px] h-[1px] w-full"
                    style={{ backgroundColor: glass.border }}
                  />
                  <View className="flex-row items-center justify-between">
                    <Text className="text-[13px] text-muted">{t('common.total')}</Text>
                    <Text className="font-bold text-[22px]" style={{ color: colors.brandInk }}>
                      {formatSum(total, locale)}
                    </Text>
                  </View>

                  <Button
                    label={t('cart.order')}
                    size="lg"
                    className="mt-[12px]"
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
