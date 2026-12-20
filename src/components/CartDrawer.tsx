import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { useNow } from '../lib/useNow';
import { RESTAURANTS } from '../mock/restaurants';
import type { RootStackParamList } from '../navigation/types';
import {
  FREE_DELIVERY_FROM,
  MAX_LINE_QTY,
  selectDeliveryFee,
  selectItemsTotal,
  useCartStore,
} from '../store/cart';
import { useLocaleStore } from '../store/locale';
import { themeVars, useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import { getOpenState } from '../utils/hours';
import { dishUnitPrice, findDish, modifierLabels } from '../utils/menu';
import { Button } from './Button';
import { ClosedNotice } from './ClosedNotice';
import { GlassContainer, ModalScope } from './GlassContainer';
import { QtyStepper } from './QtyStepper';
import { RemoteImage } from './RemoteImage';

type Props = {
  open: boolean;
  onClose: () => void;
};

const DURATION = 240;
/** Pastga shu masofadan ko'p surilsa savat yopiladi. */
const CLOSE_DISTANCE = 120;
/** Shundan past ekranlarda ixcham rejim (kichik telefonlar). */
const COMPACT_HEIGHT = 700;
/** Planshet/katta ekranda panel shu kenglikdan oshmaydi. */
const MAX_PANEL_WIDTH = 560;
/** Bitta progress chizig'ining noldan katta ko'rinadigan ulushi. */
const MIN_PROGRESS_FILL = 0.05;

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
  /** Panel o'rami: keng ekranda markazda, o'zi bosishni ushlab qoladi. */
  panelWrap: {
    width: '100%',
  },
  /** Bepul yetkazish progressi. */
  track: {
    height: 7,
    flexDirection: 'row',
    overflow: 'hidden',
    borderRadius: RADIUS.pill,
  },
  /** Karta ichidagi qator (taom). */
  itemCard: {
    overflow: 'hidden',
    borderWidth: 1,
  },
  /** Sarlavhadagi ikonka doira (yopish/tozalash). */
  iconBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
});

function SummaryRow({
  label,
  value,
  valueColor,
  strikeValue,
}: {
  label: string;
  value: string;
  valueColor?: string;
  strikeValue?: string;
}) {
  return (
    <View className="flex-row items-center justify-between py-[3px]">
      <Text className="text-[13px] text-muted">{label}</Text>
      <View className="flex-row items-center">
        {strikeValue ? (
          <Text
            className="mr-[6px] text-[12px] text-muted"
            style={{ textDecorationLine: 'line-through' }}
          >
            {strikeValue}
          </Text>
        ) : null}
        <Text
          className="text-[13px] font-medium text-ink"
          style={valueColor ? { color: valueColor } : undefined}
        >
          {value}
        </Text>
      </View>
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
  const { width, height } = useWindowDimensions();
  const now = useNow(60000);
  const compact = height < COMPACT_HEIGHT;

  /** Panel maksimal balandligi: status bar va tepa bo'shliqni hisobga oladi. */
  const panelMaxHeight = Math.max(
    280,
    height - Math.max(insets.top, 12) - (compact ? 6 : 24),
  );

  const translateY = useSharedValue(0);
  const backdrop = useSharedValue(0);
  const [mounted, setMounted] = useState(false);
  const wasOpen = useRef(false);
  const openRef = useRef(open);

  // Ochilganda modalni ko'rsatamiz; yopilganda animatsiya tugagach effekt o'chiradi.
  if (open && !mounted) {
    setMounted(true);
  }

  const lines = useCartStore((state) => state.lines);
  const restaurantId = useCartStore((state) => state.restaurantId);
  const setQty = useCartStore((state) => state.setQty);
  const removeLine = useCartStore((state) => state.removeLine);
  const clear = useCartStore((state) => state.clear);

  /** Mock'da topilmagan (eski/o'chgan) qatorlar ko'rsatilmaydi va hisobga olinmaydi. */
  const validLines = useMemo(
    () => lines.filter((line) => Boolean(findDish(line.dishId))),
    [lines],
  );

  const restaurant = restaurantId
    ? (RESTAURANTS.find((item) => item.id === restaurantId) ?? null)
    : null;
  const openState = restaurant ? getOpenState(restaurant.schedule, new Date(now)) : null;
  const closedNow = openState != null && !openState.open;
  const itemsTotal = useCartStore((state) => selectItemsTotal(state, dishUnitPrice));
  const deliveryFee = useCartStore((state) =>
    selectDeliveryFee(
      state,
      restaurant ? { deliveryFee: restaurant.deliveryFee } : null,
      dishUnitPrice,
    ),
  );
  const total = itemsTotal + deliveryFee;
  const itemCount = validLines.reduce((sum, line) => sum + line.qty, 0);
  const isEmpty = validLines.length === 0;

  /** Bepul yetkazish holati. */
  const freeDeliveryProgress = Math.min(1, itemsTotal / FREE_DELIVERY_FROM);
  const freeDeliveryRemaining = Math.max(0, FREE_DELIVERY_FROM - itemsTotal);
  const freeDeliveryDone = freeDeliveryRemaining <= 0;
  const progressFill = Math.max(freeDeliveryProgress, MIN_PROGRESS_FILL);

  /** Yopilish animatsiyasi tugagach modalni yashiradi (qayta ochilgan bo'lsa — emas). */
  const handleClosed = useCallback(() => {
    if (!openRef.current) setMounted(false);
  }, []);

  useEffect(() => {
    // Refni effekt ichida yangilaymiz — render paytida ref o'zgartirilmaydi.
    openRef.current = open;
    if (open) {
      // Faqat yopiqdan ochilganda animatsiya qilamiz — balandlik o'zgarsa (klaviatura,
      // orientatsiya) panel joyida qoladi va qayta sakramaydi.
      if (!wasOpen.current) {
        translateY.value = Math.max(height, 1);
        translateY.value = withTiming(0, { duration: DURATION });
        backdrop.value = withTiming(1, { duration: DURATION });
      }
      wasOpen.current = true;
    } else if (wasOpen.current) {
      wasOpen.current = false;
      translateY.value = withTiming(Math.max(height, 1), { duration: DURATION });
      backdrop.value = withTiming(0, { duration: DURATION }, (finished) => {
        if (finished) runOnJS(handleClosed)();
      });
    }
  }, [open, height, translateY, backdrop, handleClosed]);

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
            backdrop.value = Math.max(0, 1 - next / 320);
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
            backdrop.value = withTiming(1, { duration: DURATION });
          })(gesture.vy);
        },
        onPanResponderTerminate: () => {
          runOnUI(() => {
            'worklet';
            translateY.value = withTiming(0, { duration: DURATION });
            backdrop.value = withTiming(1, { duration: DURATION });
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

  const paddingX = compact ? 14 : 16;

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <ModalScope>
        <View className="flex-1 justify-end" style={themeVars(colors)}>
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
            accessibilityViewIsModal
            style={[
              styles.panelWrap,
              panelStyle,
              {
                maxHeight: panelMaxHeight,
                maxWidth: width >= 600 ? MAX_PANEL_WIDTH : undefined,
                alignSelf: 'center',
              },
            ]}
          >
            <GlassContainer
              tone="strong"
              edge="top"
              radius={RADIUS.xl}
              padding={0}
              blur={48}
              shadow
              shrink
              tint={resolved === 'dark' ? 'rgba(8, 12, 24, 0.78)' : 'rgba(255, 255, 255, 0.62)'}
            >
              {/* Ushlagich: pastga tortilsa savat yopiladi. */}
              <View
                {...panResponder.panHandlers}
                className="items-center pb-[6px] pt-[10px]"
              >
                <View
                  className="h-[4px] w-[44px] rounded-pill"
                  style={{ backgroundColor: glass.borderStrong }}
                />
              </View>

              {/* Sarlavha: nom + soni, Tozalash va Yopish */}
              <View
                className="flex-row items-center justify-between"
                style={{
                  paddingHorizontal: paddingX + 4,
                  paddingBottom: compact ? 10 : 12,
                  paddingTop: 2,
                }}
              >
                <View className="mr-[8px] flex-1 flex-row items-center">
                  <Text
                    numberOfLines={1}
                    className="font-bold text-ink"
                    style={{ fontSize: compact ? 21 : 23, lineHeight: compact ? 26 : 28 }}
                  >
                    {t('cart.title')}
                  </Text>
                  {itemCount > 0 ? (
                    <View className="ml-[8px] rounded-pill bg-brand-soft px-[9px] py-[3px]">
                      <Text className="font-semibold text-[12px] text-brand-ink">
                        {itemCount}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <View className="flex-row items-center">
                  {!isEmpty ? (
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
                    className="h-[38px] w-[38px]"
                    style={[
                      styles.iconBtn,
                      { borderColor: glass.border, backgroundColor: glass.bg },
                    ]}
                  >
                    <Ionicons name="close" size={19} color={colors.ink} />
                  </Pressable>
                </View>
              </View>

              <View className="h-[1px] w-full" style={{ backgroundColor: glass.border }} />

              {isEmpty ? (
                <View
                  className="items-center px-[24px] pt-[26px]"
                  style={{ paddingBottom: Math.max(insets.bottom, 30) }}
                >
                  <View
                    className="h-[84px] w-[84px] items-center justify-center rounded-pill"
                    style={{
                      backgroundColor: glass.accentBg,
                      borderWidth: 1,
                      borderColor: glass.accentBorder,
                    }}
                  >
                    <Ionicons name="bag-handle-outline" size={36} color={colors.brandInk} />
                  </View>
                  <Text className="mt-[16px] font-bold text-[18px] text-ink">
                    {t('cart.empty')}
                  </Text>
                  <Text className="mt-[6px] max-w-[260px] text-center text-[13px] leading-[18px] text-muted">
                    {t('cart.emptyText')}
                  </Text>
                  <Button
                    label={t('cart.viewMenu')}
                    size="md"
                    className="mt-[20px] w-full"
                    onPress={onClose}
                  />
                </View>
              ) : (
                <>
                  {/* Bepul yetkazish, restoran va taomlar — bitta scroll ichida. */}
                  <ScrollView
                    overScrollMode="never"
                    showsVerticalScrollIndicator={false}
                    bounces={false}
                    style={{ flexGrow: 0, flexShrink: 1 }}
                    contentContainerStyle={{
                      paddingHorizontal: paddingX,
                      paddingTop: compact ? 10 : 14,
                      paddingBottom: 6,
                    }}
                  >
                    {/* Bepul yetkazish kartasi */}
                    <View
                      style={[
                        styles.itemCard,
                        {
                          borderRadius: RADIUS.lg,
                          borderColor: freeDeliveryDone ? glass.border : glass.accentBorder,
                          backgroundColor: freeDeliveryDone
                            ? colors.goodSoft
                            : glass.accentBg,
                          padding: compact ? 10 : 12,
                        },
                      ]}
                    >
                      <View className="flex-row items-center">
                        {freeDeliveryDone ? (
                          <View
                            className="h-[40px] w-[40px] items-center justify-center rounded-pill"
                            style={{ backgroundColor: colors.good }}
                          >
                            <Ionicons name="checkmark" size={22} color={colors.white} />
                          </View>
                        ) : (
                          <View
                            className="h-[40px] w-[40px] overflow-hidden rounded-pill"
                            style={{ backgroundColor: colors.brand }}
                          >
                            <LinearGradient
                              colors={[colors.brand, colors.brandDeep]}
                              start={{ x: 0, y: 0 }}
                              end={{ x: 1, y: 1 }}
                              style={StyleSheet.absoluteFill}
                            />
                            <View className="flex-1 items-center justify-center">
                              <Ionicons name="bicycle" size={20} color={colors.onBrand} />
                            </View>
                          </View>
                        )}
                        <View className="ml-[12px] flex-1">
                          {freeDeliveryDone ? (
                            <Text
                              numberOfLines={1}
                              className="font-semibold text-[14px]"
                              style={{ color: colors.good }}
                            >
                              {t('cart.freeDeliveryReached')}
                            </Text>
                          ) : (
                            <>
                              <Text numberOfLines={1} className="text-[12px] text-muted">
                                {t('cart.freeDeliveryUntil')}
                              </Text>
                              <Text
                                numberOfLines={1}
                                className="mt-[2px] font-bold text-[14px]"
                                style={{ color: colors.brandInk }}
                              >
                                {t('cart.freeDeliveryLeft', {
                                  amount: formatSum(freeDeliveryRemaining, locale),
                                })}
                              </Text>
                            </>
                          )}
                        </View>
                        {!freeDeliveryDone ? (
                          <View className="ml-[8px] rounded-pill px-[8px] py-[3px]" style={{ backgroundColor: glass.bg }}>
                            <Text className="font-semibold text-[11px] text-muted">
                              {`${Math.round(freeDeliveryProgress * 100)}%`}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      {freeDeliveryDone ? null : (
                        <View
                          style={[
                            styles.track,
                            {
                              marginTop: compact ? 9 : 11,
                              backgroundColor: glass.borderStrong,
                            },
                          ]}
                        >
                          <View style={{ flex: progressFill, overflow: 'hidden' }}>
                            <LinearGradient
                              colors={[colors.brandDeep, colors.brand]}
                              start={{ x: 0, y: 0 }}
                              end={{ x: 1, y: 0 }}
                              style={{ height: 7, borderRadius: RADIUS.pill }}
                            />
                          </View>
                          <View style={{ flex: 1 - progressFill }} />
                        </View>
                      )}
                    </View>

                    {/* Restoran nomi — ixcham chip */}
                    {restaurant ? (
                      <View
                        className="flex-row items-center self-start rounded-pill px-[10px]"
                        style={{
                          marginTop: compact ? 10 : 12,
                          height: 30,
                          backgroundColor: glass.bg,
                          borderWidth: 1,
                          borderColor: glass.border,
                        }}
                      >
                        <Ionicons name="storefront-outline" size={13} color={colors.brandInk} />
                        <Text
                          numberOfLines={1}
                          ellipsizeMode="tail"
                          className="ml-[6px] max-w-[220px] font-medium text-[12px] text-ink"
                        >
                          {restaurant.name}
                        </Text>
                      </View>
                    ) : null}

                    {/* Taomlar ro'yxati */}
                    <View style={{ marginTop: compact ? 8 : 10 }}>
                      {validLines.map((line) => {
                        const dish = findDish(line.dishId);
                        if (!dish) return null;
                        const modifiers = modifierLabels(line.dishId, line.modifierIds);
                        const lineTotal =
                          dishUnitPrice(line.dishId, line.modifierIds) * line.qty;
                        const imageSize = compact ? 58 : 68;

                        return (
                          <View
                            key={line.lineId}
                            style={[
                              styles.itemCard,
                              {
                                marginBottom: 10,
                                borderRadius: RADIUS.lg,
                                borderColor: glass.border,
                                backgroundColor: glass.bg,
                                padding: compact ? 8 : 10,
                              },
                            ]}
                          >
                            <View className="flex-row items-center">
                              <RemoteImage
                                uri={dish.image}
                                style={{
                                  width: imageSize,
                                  height: imageSize,
                                  borderRadius: RADIUS.md,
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
                                    className="-mr-[2px] -mt-[2px] h-[30px] w-[30px] items-center justify-center rounded-pill"
                                    style={{ backgroundColor: glass.bgStrong }}
                                  >
                                    <Ionicons
                                      name="trash-outline"
                                      size={15}
                                      color={colors.muted}
                                    />
                                  </Pressable>
                                </View>
                                {modifiers ? (
                                  <View className="mt-[3px] flex-row items-center">
                                    <Ionicons
                                      name="options-outline"
                                      size={12}
                                      color={colors.muted}
                                    />
                                    <Text
                                      numberOfLines={1}
                                      ellipsizeMode="tail"
                                      className="ml-[4px] flex-1 text-[12px] text-muted"
                                    >
                                      {modifiers}
                                    </Text>
                                  </View>
                                ) : null}
                                <View
                                  className="flex-row items-center justify-between"
                                  style={{ marginTop: compact ? 8 : 10 }}
                                >
                                  <Text className="font-bold text-[15px] text-ink">
                                    {formatSum(lineTotal, locale)}
                                  </Text>
                                  <QtyStepper
                                    size={30}
                                    value={line.qty}
                                    min={1}
                                    max={MAX_LINE_QTY}
                                    onMinus={() => setQty(line.lineId, line.qty - 1)}
                                    onPlus={() => setQty(line.lineId, line.qty + 1)}
                                  />
                                </View>
                              </View>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </ScrollView>

                  {/* Footer: hisob-kitob va CTA */}
                  <View style={{ paddingHorizontal: paddingX }}>
                    <View className="h-[1px] w-full" style={{ backgroundColor: glass.border }} />
                    <View style={{ marginTop: compact ? 8 : 10, marginBottom: compact ? 8 : 10 }}>
                      <SummaryRow label={t('cart.items')} value={formatSum(itemsTotal, locale)} />
                      <SummaryRow
                        label={t('cart.delivery')}
                        value={deliveryFee === 0 ? t('cart.free') : formatSum(deliveryFee, locale)}
                        valueColor={deliveryFee === 0 ? colors.good : undefined}
                        strikeValue={
                          deliveryFee === 0 && restaurant && restaurant.deliveryFee > 0
                            ? formatSum(restaurant.deliveryFee, locale)
                            : undefined
                        }
                      />
                    </View>
                    <View
                      className="flex-row items-center justify-between overflow-hidden rounded-[18px] px-[14px]"
                      style={{
                        backgroundColor: glass.bg,
                        borderWidth: 1,
                        borderColor: glass.border,
                        paddingVertical: compact ? 10 : 12,
                      }}
                    >
                      <Text className="font-semibold text-[14px] text-muted">
                        {t('common.total')}
                      </Text>
                      <Text
                        className="font-bold text-ink"
                        style={{
                          fontSize: compact ? 22 : 25,
                          lineHeight: compact ? 28 : 31,
                        }}
                      >
                        {formatSum(total, locale)}
                      </Text>
                    </View>

                    {openState && closedNow && !isEmpty ? (
                      <ClosedNotice
                        state={openState}
                        hint={t('hours.closedCartHint')}
                        style={{ marginTop: compact ? 10 : 12 }}
                      />
                    ) : null}

                    <Button
                      label={t('cart.order')}
                      size={compact ? 'md' : 'lg'}
                      className={compact ? 'mt-[10px]' : 'mt-[12px]'}
                      disabled={isEmpty || closedNow}
                      onPress={() => {
                        // Holat bir daqiqada yangilanadi — amal paytida vaqtni qayta tekshiramiz.
                        if (restaurant && !getOpenState(restaurant.schedule, new Date()).open) {
                          return;
                        }
                        onClose();
                        navigation.navigate('Checkout');
                      }}
                    />

                    <View
                      className="flex-row items-center justify-center"
                      style={{
                        marginTop: compact ? 8 : 10,
                        paddingBottom: Math.max(insets.bottom, compact ? 12 : 16),
                      }}
                    >
                      <Ionicons name="shield-checkmark-outline" size={13} color={colors.muted} />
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
