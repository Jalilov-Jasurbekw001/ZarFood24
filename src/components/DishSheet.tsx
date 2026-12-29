import Ionicons from '@expo/vector-icons/Ionicons';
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

import { formatSum } from '../lib/format';
import type { Dish } from '../mock/restaurants';
import { useLocaleStore } from '../store/locale';
import { themeVars, useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import { Button } from './Button';
import { GlassCard, GlassContainer, ModalScope } from './GlassContainer';
import { QtyStepper } from './QtyStepper';
import { RemoteImage } from './RemoteImage';

type Props = {
  /** null bo'lsa sheet yopiladi. */
  dish: Dish | null;
  onClose: () => void;
  onAdd: (dish: Dish, modifierIds: string[], qty: number) => void;
  /** Restoran yopiq bo'lsa — keyingi ochilish matni (savatga qo'shish bloklanadi). */
  closedReason?: string | null;
};

const DURATION = 220;
/** Pastga shu masofadan ko'p surilsa oyna yopiladi. */
const CLOSE_DISTANCE = 120;
/** Sheet pastki paneli (qty + total + CTA) uchun joy. */
const FOOTER_SPACE = 256;

const styles = StyleSheet.create({
  /** Panel o'rami: tashqi bosish Pressable'iga yo'l bermaslik uchun. */
  panelWrap: {
    maxHeight: '85%',
  },
  /** Sheet tepasidagi ushlagich (drag handle). */
  handleWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 26,
    paddingTop: 8,
    alignItems: 'center',
    zIndex: 2,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: RADIUS.pill,
  },
  /** Rasm ustidagi yopish va sevimli tugmalari. */
  imageActions: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});

export function DishSheet({ dish, onClose, onAdd, closedReason = null }: Props) {
  const { t } = useTranslation();
  const { colors, glass, resolved } = useTheme();
  const locale = useLocaleStore((state) => state.locale);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  /** Past ekranlarda ixcham rejim — tavsif va narx uchun joy qoladi. */
  const compact = height < 620;
  const [qty, setQty] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [favorite, setFavorite] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [current, setCurrent] = useState<Dish | null>(dish);
  const [lastDish, setLastDish] = useState<Dish | null>(dish);

  // `dish` prop'i o'zgarsa, tanlovni render paytida yangilaymiz (effektsiz).
  if (dish !== lastDish) {
    setLastDish(dish);
    if (dish) {
      setCurrent(dish);
      setQty(1);
      setSelected([]);
      setFavorite(false);
    }
  }

  // Ochilganda modalni ko'rsatamiz; yopilganda animatsiya tugagach effekt o'chiradi.
  if (dish && !mounted) {
    setMounted(true);
  }

  const translateY = useSharedValue(height);
  const backdrop = useSharedValue(0);

  useEffect(() => {
    if (dish) {
      translateY.value = height;
      translateY.value = withTiming(0, { duration: DURATION });
      backdrop.value = withTiming(0.45, { duration: DURATION });
    } else {
      translateY.value = withTiming(height, { duration: DURATION });
      backdrop.value = withTiming(0, { duration: DURATION }, (finished) => {
        if (finished) runOnJS(setMounted)(false);
      });
    }
  }, [dish, height, translateY, backdrop]);

  const toggle = (modifierId: string) => {
    setSelected((prev) =>
      prev.includes(modifierId)
        ? prev.filter((id) => id !== modifierId)
        : [...prev, modifierId],
    );
  };

  const panelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.value }));

  /** Ushlagichdan pastga surish (swipe) — oynani yopadi. */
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

  const modifiersTotal = current
    ? current.modifiers
        .filter((modifier) => selected.includes(modifier.id))
        .reduce((sum, modifier) => sum + modifier.price, 0)
    : 0;
  const unitPrice = (current?.price ?? 0) + modifiersTotal;
  const total = unitPrice * qty;
  /** Yopiq ogohlantirishi pastki panelga qo'shilganda scroll maydoni shuncha kamayadi. */
  const footerSpace = closedReason ? FOOTER_SPACE + 64 : FOOTER_SPACE;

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

        {/* Sheet tashqarisiga bosilsa oyna yopiladi. */}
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
            tint={resolved === 'dark' ? 'rgba(8, 12, 24, 0.78)' : 'rgba(255, 255, 255, 0.6)'}
          >
            {current ? (
              <>
                <ScrollView overScrollMode="never"
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                  style={{ maxHeight: Math.max(240, height * 0.85 - footerSpace) }}
                  contentContainerStyle={{ paddingBottom: 16 }}
                >
                  <View>
                    <View {...panResponder.panHandlers} style={styles.handleWrap}>
                      <View style={[styles.handle, { backgroundColor: glass.borderStrong }]} />
                    </View>
                    <RemoteImage
                      uri={current.image}
                      style={{ width: '100%', height: compact ? 150 : 200 }}
                      iconSize={40}
                    />

                    <View
                      pointerEvents="box-none"
                      style={styles.imageActions}
                    >
                      <Pressable
                        onPress={onClose}
                        accessibilityRole="button"
                        accessibilityLabel={t('common.close')}
                        hitSlop={8}
                      >
                        <GlassContainer
                          tone="strong"
                          radius={RADIUS.pill}
                          padding={0}
                          style={{ width: 48, height: 48 }}
                        >
                          <View className="items-center justify-center" style={{ width: 48, height: 48 }}>
                            <Ionicons name="close" size={22} color={colors.ink} />
                          </View>
                        </GlassContainer>
                      </Pressable>

                      <Pressable
                        onPress={() => setFavorite((value) => !value)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: favorite }}
                        accessibilityLabel={t('dish.favorite')}
                        hitSlop={8}
                      >
                        <GlassContainer
                          tone="strong"
                          radius={RADIUS.pill}
                          padding={0}
                          style={{ width: 48, height: 48 }}
                        >
                          <View className="items-center justify-center" style={{ width: 48, height: 48 }}>
                            <Ionicons
                              name={favorite ? 'heart' : 'heart-outline'}
                              size={22}
                              color={favorite ? colors.brand : colors.ink}
                            />
                          </View>
                        </GlassContainer>
                      </Pressable>
                    </View>
                  </View>

                  <GlassCard
                    tone="strong"
                    padding={16}
                    radius={RADIUS.lg}
                    shadow
                    style={{ marginHorizontal: 16, marginTop: -32 }}
                  >
                    <Text
                      numberOfLines={2}
                      ellipsizeMode="tail"
                      className="font-bold text-[20px] text-ink"
                    >
                      {current.name}
                    </Text>
                    <Text numberOfLines={2} className="mt-[8px] text-[13px] text-muted">
                      {current.description}
                    </Text>
                    <View className="mt-[8px] flex-row items-center">
                      <Text className="text-[12px] text-muted">
                        {t('dish.weight', { grams: current.weightG })}
                      </Text>
                      <Text className="mx-[8px] text-[12px] text-muted">{'·'}</Text>
                      <Text className="font-semibold text-[14px]" style={{ color: colors.brandInk }}>
                        {formatSum(current.price, locale)}
                      </Text>
                    </View>
                  </GlassCard>

                  {current.modifiers.length > 0 ? (
                    <View className="mt-[24px] px-[16px]">
                          <View className="flex-row items-center justify-between">
                          <Text className="font-semibold text-[15px] text-ink">
                            {t('dish.addons')}
                          </Text>
                          <Text className="text-[12px] text-muted">{t('dish.optional')}</Text>
                        </View>
                        {current.modifiers.map((modifier) => {
                          const active = selected.includes(modifier.id);
                          return (
                            <Pressable
                              key={modifier.id}
                              onPress={() => toggle(modifier.id)}
                              accessibilityRole="checkbox"
                              accessibilityState={{ checked: active }}
                              style={({ pressed }) => ({
                                marginTop: 8,
                                opacity: pressed ? 0.9 : 1,
                              })}
                            >
                              <GlassContainer
                                tone={active ? 'accent' : 'default'}
                                padding={8}
                                radius={RADIUS.lg}
                              >
                                <View className="flex-row items-center justify-between">
                                  <View className="mr-[8px] flex-1 flex-row items-center">
                                    <View
                                      className="h-[32px] w-[32px] items-center justify-center rounded-pill"
                                      style={{
                                        borderWidth: 1,
                                        borderColor: active ? colors.brand : glass.borderStrong,
                                        backgroundColor: active ? colors.brand : 'transparent',
                                      }}
                                    >
                                      <Ionicons
                                        name={active ? 'checkmark' : 'add'}
                                        size={active ? 16 : 18}
                                        color={active ? colors.onBrand : colors.muted}
                                      />
                                    </View>
                                    <Text
                                      numberOfLines={1}
                                      ellipsizeMode="tail"
                                      className="ml-[16px] flex-1 text-[14px] text-ink"
                                    >
                                      {modifier.label}
                                    </Text>
                                  </View>
                                  <Text
                                    className={`text-[13px] font-medium ${active ? 'text-ink' : 'text-muted'}`}
                                  >{`+${formatSum(modifier.price, locale)}`}</Text>
                                </View>
                              </GlassContainer>
                            </Pressable>
                          );
                        })}
                      </View>
                    ) : null}
                </ScrollView>

                <View
                  className={compact ? 'px-[16px] pt-[10px]' : 'px-[16px] pt-[16px]'}
                  style={{ paddingBottom: Math.max(insets.bottom, compact ? 12 : 16) }}
                >
                  <GlassCard tone="strong" radius={RADIUS.lg} padding={16} shadow>
                    <View className="flex-row items-center justify-between">
                      <Text className="font-semibold text-[14px] text-ink">{t('dish.qty')}</Text>
                      <QtyStepper
                        value={qty}
                        min={1}
                        onMinus={() => setQty((value) => Math.max(1, value - 1))}
                        onPlus={() => setQty((value) => Math.min(20, value + 1))}
                      />
                    </View>

                    <View
                      className="flex-row items-end justify-between"
                      style={{ marginTop: compact ? 10 : 16 }}
                    >
                      <Text className="text-[12px] text-muted">{t('common.total')}</Text>
                      <Text className="font-bold text-[22px]" style={{ color: colors.brandInk }}>
                        {formatSum(total, locale)}
                      </Text>
                    </View>

                    {closedReason ? (
                      <View
                        accessibilityRole="alert"
                        style={{
                          marginTop: compact ? 10 : 12,
                          borderRadius: RADIUS.md,
                          borderWidth: 1,
                          borderColor: glass.border,
                          backgroundColor: colors.warningSoft,
                          paddingHorizontal: 12,
                          paddingVertical: 8,
                        }}
                      >
                        <Text className="font-semibold text-[12px]" style={{ color: colors.warning }}>
                          {t('hours.closedTitle')}
                        </Text>
                        <Text numberOfLines={1} className="mt-[1px] text-[11.5px] text-ink">
                          {closedReason}
                        </Text>
                      </View>
                    ) : null}

                    <Button
                      label={closedReason ? t('hours.closedReason') : t('dish.add')}
                      size="lg"
                      className={compact ? 'mt-[12px]' : 'mt-[16px]'}
                      disabled={Boolean(closedReason)}
                      onPress={() => {
                        if (closedReason) return;
                        onAdd(current, selected, qty);
                      }}
                    />
                  </GlassCard>
                </View>
              </>
            ) : null}
          </GlassContainer>
        </Animated.View>
        </View>
      </ModalScope>
    </Modal>
  );
}
