import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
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
/** Shundan past ekranlarda ixcham rejim (kichik telefonlar). */
const COMPACT_HEIGHT = 700;

const styles = StyleSheet.create({
  /** Kichik ghost tugma ("Tozalash"). */
  ghostBtn: {
    height: 36,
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
  panelWrapCompact: {
    maxHeight: '94%',
  },
  /** Bepul yetkazish progressi. */
  track: {
    height: 6,
    flexDirection: 'row',
    overflow: 'hidden',
    borderRadius: RADIUS.pill,
  },
});

function SummaryRow({
  label,
  value,
  valueColor,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <View className="flex-row items-center justify-between py-[3px]">
      <Text className="text-[13px] text-muted">{label}</Text>
      <Text
        className="text-[13px] font-medium text-ink"
        style={valueColor ? { color: valueColor } : undefined}
      >
        {value}
      </Text>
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
  const compact = height < COMPACT_HEIGHT;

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
  const freeDeliveryDone = freeDeliveryRemaining <= 0;
  /** Progress chizig'i noldan katta ko'rinishi uchun minimal ulush. */
  const progressFill = Math.max(freeDeliveryProgress, 0.04);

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
          <Animated.View
            style={[styles.panelWrap, compact && styles.panelWrapCompact, panelStyle]}
          >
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
              <View {...panResponder.panHandlers} className="items-center pb-[6px] pt-[10px]">
                <View
                  className="h-[4px] w-[44px] rounded-pill"
                  style={{ backgroundColor: glass.borderStrong }}
                />
              </View>

              {/* Sarlavha: nom + soni, Tozalash va Yopish */}
              <View
                className="flex-row items-center justify-between px-[20px] pb-[12px] pt-[4px]"
              >
                <View className="flex-row items-center">
                  <Text className="font-bold text-[22px] text-ink">{t('cart.title')}</Text>
                  {itemCount > 0 ? (
                    <View className="ml-[10px] rounded-pill bg-brand-soft px-[10px] py-[3px]">
                      <Text className="font-semibold text-[12px] text-brand-ink">{itemCount}</Text>
                    </View>
                  ) : null}
                </View>
                <View className="flex-row items-center">
                  {lines.length > 0 ? (
                    <Pressable
                      onPress={confirmClear}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={t('cart.clearTitle')}
                      className="mr-[8px]"
                      style={[
                        styles.ghostBtn,
                        { borderColor: glass.border, backgroundColor: glass.bg },
                      ]}
                    >
                      <Ionicons name="trash-outline" size={14} color={colors.brandInk} />
                      <Text className="ml-[6px] font-medium text-[12px] text-brand-ink">
                        {t('common.clear')}
                      </Text>
                    </Pressable>
                  ) : null}
                  <Pressable
                    onPress={onClose}
                    hitSlop={6}
                    accessibilityRole="button"
                    accessibilityLabel={t('common.close')}
                    className="h-[36px] w-[36px] items-center justify-center rounded-pill"
                    style={{ borderWidth: 1, borderColor: glass.border, backgroundColor: glass.bg }}
                  >
                    <Ionicons name="close" size={18} color={colors.ink} />
                  </Pressable>
                </View>
              </View>

              <View className="h-[1px] w-full" style={{ backgroundColor: glass.border }} />

              {lines.length === 0 ? (
                <View className="items-center px-[24px] pb-[36px] pt-[28px]">
                  <View
                    className="h-[72px] w-[72px] items-center justify-center rounded-pill"
                    style={{
                      backgroundColor: glass.bg,
                      borderWidth: 1,
                      borderColor: glass.border,
                    }}
                  >
                    <Ionicons name="cart-outline" size={30} color={colors.muted} />
                  </View>
                  <Text className="mt-[16px] font-semibold text-[17px] text-ink">
                    {t('cart.empty')}
                  </Text>
                  <Text className="mt-[6px] text-center text-[13px] leading-[18px] text-muted">
                    {t('cart.emptyText')}
                  </Text>
                  <Button label={t('cart.viewMenu')} onPress={onClose} className="mt-[20px]" />
                </View>
              ) : (
                <>
                  {/* Bepul yetkazish holati, restoran va taomlar — bitta scroll ichida. */}
                  <ScrollView
                    overScrollMode="never"
                    showsVerticalScrollIndicator={false}
                    style={{ flexGrow: 0, flexShrink: 1 }}
                    contentContainerStyle={{
                      paddingHorizontal: 16,
                      paddingTop: compact ? 10 : 14,
                      paddingBottom: 8,
                    }}
                  >
                    <GlassContainer flat padding={compact ? 8 : 16} radius={RADIUS.md}>
                      <View className="flex-row items-center">
                        <View
                          className="h-[36px] w-[36px] items-center justify-center rounded-pill"
                          style={{
                            backgroundColor: freeDeliveryDone ? colors.goodSoft : glass.accentBg,
                          }}
                        >
                          <Ionicons
                            name={freeDeliveryDone ? 'checkmark-circle' : 'bicycle'}
                            size={18}
                            color={freeDeliveryDone ? colors.good : colors.brandInk}
                          />
                        </View>
                        <View className="ml-[12px] flex-1">
                          {freeDeliveryDone ? (
                            <Text numberOfLines={1} className="text-[14px] font-semibold text-ink">
                              {t('cart.freeDeliveryReached')}
                            </Text>
                          ) : (
                            <>
                              <Text numberOfLines={1} className="text-[12px] text-muted">
                                {t('cart.freeDeliveryUntil')}
                              </Text>
                              <Text
                                numberOfLines={1}
                                className="mt-[2px] text-[14px] font-semibold"
                                style={{ color: colors.brandInk }}
                              >
                                {t('cart.freeDeliveryLeft', {
                                  amount: formatSum(freeDeliveryRemaining, locale),
                                })}
                              </Text>
                            </>
                          )}
                        </View>
                      </View>
                      {freeDeliveryDone ? null : (
                        <View
                          style={[
                            styles.track,
                            {
                              marginTop: compact ? 8 : 10,
                              backgroundColor: glass.border,
                            },
                          ]}
                        >
                          <View style={{ flex: progressFill, overflow: 'hidden' }}>
                            <LinearGradient
                              colors={[colors.brandDeep, colors.brand]}
                              start={{ x: 0, y: 0 }}
                              end={{ x: 1, y: 0 }}
                              style={{ height: 6, borderRadius: RADIUS.pill }}
                            />
                          </View>
                          <View style={{ flex: 1 - progressFill }} />
                        </View>
                      )}
                    </GlassContainer>

                    {restaurant ? (
                      <View
                        className="flex-row items-center px-[4px]"
                        style={{ marginTop: compact ? 10 : 14 }}
                      >
                        <Ionicons name="storefront-outline" size={14} color={colors.muted} />
                        <Text
                          numberOfLines={1}
                          ellipsizeMode="tail"
                          className="ml-[6px] flex-1 text-[13px] font-medium text-ink"
                        >
                          {restaurant.name}
                        </Text>
                      </View>
                    ) : null}

                    <View style={{ marginTop: compact ? 8 : 10 }}>
                      {lines.map((line) => {
                        const dish = findDish(line.dishId);
                        if (!dish) return null;
                        const modifiers = modifierLabels(line.dishId, line.modifierIds);
                        const lineTotal =
                          dishUnitPrice(line.dishId, line.modifierIds) * line.qty;
                        const imageSize = compact ? 56 : 64;

                        return (
                          <View key={line.lineId} className="mb-[10px]">
                            <GlassContainer flat padding={8} radius={RADIUS.md}>
                              <View className="flex-row items-center">
                                <RemoteImage
                                  uri={dish.image}
                                  style={{
                                    width: imageSize,
                                    height: imageSize,
                                    borderRadius: RADIUS.md - 4,
                                  }}
                                  iconSize={20}
                                  transition={120}
                                />
                                <View className="ml-[12px] flex-1">
                                  <View className="flex-row items-start">
                                    <Text
                                      numberOfLines={2}
                                      ellipsizeMode="tail"
                                      className="flex-1 font-semibold text-[15px] leading-[20px] text-ink"
                                    >
                                      {dish.name}
                                    </Text>
                                    <Pressable
                                      onPress={() => removeLine(line.lineId)}
                                      hitSlop={8}
                                      accessibilityRole="button"
                                      accessibilityLabel={`${dish.name} ${t('cart.remove')}`}
                                      className="-mr-[2px] -mt-[2px] h-[28px] w-[28px] items-center justify-center rounded-pill"
                                    >
                                      <Ionicons
                                        name="trash-outline"
                                        size={15}
                                        color={colors.muted}
                                      />
                                    </Pressable>
                                  </View>
                                  {modifiers ? (
                                    <Text
                                      numberOfLines={1}
                                      ellipsizeMode="tail"
                                      className="mt-[2px] text-[12px] text-muted"
                                    >
                                      {modifiers}
                                    </Text>
                                  ) : null}
                                  <View className="mt-[8px] flex-row items-center justify-between">
                                    <Text className="font-semibold text-[15px] text-ink">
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
                    </View>
                  </ScrollView>

                  <View
                    className="px-[16px]"
                    style={{
                      paddingTop: compact ? 10 : 12,
                      paddingBottom: Math.max(insets.bottom, compact ? 12 : 16),
                    }}
                  >
                    <View className="h-[1px] w-full" style={{ backgroundColor: glass.border }} />
                    <View
                      style={{
                        marginTop: compact ? 8 : 10,
                        marginBottom: compact ? 8 : 10,
                      }}
                    >
                      <SummaryRow label={t('cart.items')} value={formatSum(itemsTotal, locale)} />
                      <SummaryRow
                        label={t('cart.delivery')}
                        value={deliveryFee === 0 ? t('cart.free') : formatSum(deliveryFee, locale)}
                        valueColor={deliveryFee === 0 ? colors.good : undefined}
                      />
                    </View>
                    <View
                      className="flex-row items-center justify-between rounded-[16px] px-[14px]"
                      style={{
                        backgroundColor: glass.bg,
                        borderWidth: 1,
                        borderColor: glass.border,
                        paddingVertical: compact ? 10 : 12,
                      }}
                    >
                      <Text className="font-semibold text-[15px] text-ink">
                        {t('common.total')}
                      </Text>
                      <Text
                        className="font-bold text-ink"
                        style={{
                          fontSize: compact ? 22 : 24,
                          lineHeight: compact ? 28 : 30,
                        }}
                      >
                        {formatSum(total, locale)}
                      </Text>
                    </View>

                    <Button
                      label={t('cart.order')}
                      size={compact ? 'md' : 'lg'}
                      className={compact ? 'mt-[10px]' : 'mt-[12px]'}
                      disabled={lines.length === 0}
                      onPress={() => {
                        onClose();
                        navigation.navigate('Checkout');
                      }}
                    />

                    <View
                      className="flex-row items-center justify-center"
                      style={{ marginTop: compact ? 8 : 10 }}
                    >
                      <Ionicons name="lock-closed" size={12} color={colors.muted} />
                      <Text className="ml-[5px] text-[11px] text-muted">{t('cart.secure')}</Text>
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
