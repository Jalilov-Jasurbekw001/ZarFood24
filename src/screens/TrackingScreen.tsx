import Ionicons from '@expo/vector-icons/Ionicons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../components/Text';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { GlassCard, GlassContainer } from '../components/GlassContainer';
import { alert } from '../lib/alert';
import { formatSum } from '../lib/format';
import { useNow } from '../lib/useNow';
import { error as errorHaptic } from '../lib/haptics';
import { STAGE_LABEL_KEY } from '../lib/orderStatus';
import type { RootStackParamList } from '../navigation/types';
import { useLocaleStore } from '../store/locale';
import { STAGES, useOrdersStore } from '../store/orders';
import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Tracking'>;
type Params = RouteProp<RootStackParamList, 'Tracking'>;

const DEMO_STEP_MS = 7000;
const COURIER_PHONE = '+998 90 123 45 67';
const STEP_DELAY = 80;

function timeLabel(timestamp: number): string {
  const date = new Date(timestamp);
  const hours = `${date.getHours()}`.padStart(2, '0');
  const minutes = `${date.getMinutes()}`.padStart(2, '0');
  return `${hours}:${minutes}`;
}

function StepRow({
  index,
  label,
  done,
  current,
  time,
  isLast,
  lineActive,
}: {
  index: number;
  label: string;
  done: boolean;
  current: boolean;
  time: string;
  isLast: boolean;
  lineActive: boolean;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      index * STEP_DELAY,
      withTiming(1, { duration: 240 }),
    );
  }, [index, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 12 }],
  }));

  return (
    <Animated.View style={animatedStyle} className="flex-row">
      <View className="w-[28px] items-center">
        <View
          className={`h-[22px] w-[22px] items-center justify-center rounded-pill ${
            done
              ? 'bg-brand'
              : current
                ? 'border-2 border-brand bg-sunken'
                : 'border border-line bg-sunken'
          }`}
        >
          {done ? <Ionicons name="checkmark" size={14} color={colors.onBrand} /> : null}
          {current ? <View className="h-[8px] w-[8px] rounded-pill bg-brand" /> : null}
        </View>
        {!isLast ? (
          <View
            className={`my-[2px] w-[2px] flex-1 ${lineActive ? 'bg-brand' : 'bg-line'}`}
            style={{ minHeight: 26 }}
          />
        ) : null}
      </View>

      <View className={`flex-1 pl-[10px] ${isLast ? '' : 'pb-[18px]'}`}>
        <Text
          numberOfLines={2}
          className={`font-semibold text-[14px] ${done || current ? 'text-ink' : 'text-muted'}`}
        >
          {label}
        </Text>
        <Text className="mt-[2px] text-[12px] text-muted">
          {done || current ? time : t('status.noTime')}
        </Text>
      </View>
    </Animated.View>
  );
}

export function TrackingScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const locale = useLocaleStore((state) => state.locale);
  const navigation = useNavigation<Nav>();
  const { orderId } = useRoute<Params>().params;
  const insets = useSafeAreaInsets();

  const order = useOrdersStore((state) => state.orders.find((item) => item.id === orderId));
  const advanceStage = useOrdersStore((state) => state.advanceStage);
  const cancelOrder = useOrdersStore((state) => state.cancelOrder);

  const stage = order?.stage;
  const now = useNow(60000);

  useEffect(() => {
    if (!stage || stage === 'delivered') return;
    // Demo: real loyihada bu joyda backend/websocket bo'ladi.
    const timer = setInterval(() => {
      advanceStage(orderId);
    }, DEMO_STEP_MS);
    return () => clearInterval(timer);
  }, [stage, orderId, advanceStage]);

  if (!order || !stage) {
    return (
      <View className="flex-1 justify-center">
        <EmptyState
          icon="receipt-outline"
          title={t('tracking.notFound')}
          actionLabel={t('tracking.backToMenu')}
          onAction={() => navigation.popToTop()}
        />
      </View>
    );
  }

  const stageIndex = STAGES.indexOf(stage);
  const elapsedMinutes = Math.floor((now - order.placedAt) / 60000);
  const etaLeft = Math.max(1, order.etaMinutes - elapsedMinutes);
  const onTheWay = stageIndex >= 2;

  const callCourier = () => {
    Linking.openURL(`tel:${COURIER_PHONE.replace(/\D/g, '')}`).catch(() => {});
  };

  const confirmCancel = () => {
    alert(t('tracking.cancelTitle'), t('tracking.cancelText'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('tracking.cancelAction'),
        style: 'destructive',
        onPress: () => {
          errorHaptic();
          cancelOrder(order.id);
          navigation.popToTop();
        },
      },
    ]);
  };

  return (
    <ScrollView overScrollMode="never"
      className="flex-1"
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 32 + insets.bottom,
      }}
    >
      <GlassCard padding={16} radius={RADIUS.md}>
        <View className="flex-row items-center justify-between">
          <Text
            numberOfLines={1}
            className="mr-[8px] flex-1 font-bold text-[22px] text-ink"
          >
            {t('status.eta', { min: etaLeft })}
          </Text>
          <View className="rounded-pill bg-brand-soft px-[8px] py-[4px]">
            <Text numberOfLines={1} className="font-semibold text-[11px] text-brand-ink">
              {order.id}
            </Text>
          </View>
        </View>
        <View className="mt-[8px] flex-row items-center justify-between">
          <Text className="text-[13px] text-muted">{t('tracking.orderTotal')}</Text>
          <Text className="font-semibold text-[14px] text-ink">
            {formatSum(order.total, locale)}
          </Text>
        </View>
      </GlassCard>

      <GlassCard padding={16} radius={RADIUS.md} style={{ marginTop: 16 }}>
        {STAGES.map((item, index) => {
          const done = index < stageIndex;
          const current = index === stageIndex;
          const stepTime = order.placedAt + index * ((order.etaMinutes / 3) * 60000);

          return (
            <StepRow
              key={item}
              index={index}
              label={t(STAGE_LABEL_KEY[item])}
              done={done}
              current={current}
              time={timeLabel(stepTime)}
              isLast={index === STAGES.length - 1}
              lineActive={done}
            />
          );
        })}
      </GlassCard>

      {onTheWay ? (
        <GlassCard padding={0} radius={RADIUS.md} style={{ marginTop: 12 }}>
          <View className="flex-row items-center px-[16px] py-[12px]">
          <View className="h-[40px] w-[40px] items-center justify-center rounded-pill bg-brand-soft">
            <Ionicons name="person" size={20} color={colors.ink} />
          </View>
          <View className="mx-[12px] flex-1">
            <Text numberOfLines={1} className="font-semibold text-[14px] text-ink">
              {t('status.courier')}
            </Text>
            <Text numberOfLines={1} className="mt-[2px] text-[12px] text-muted">
              {COURIER_PHONE}
            </Text>
          </View>
          <Pressable
            onPress={callCourier}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={t('status.callCourier')}
            className="h-[44px] w-[44px] items-center justify-center rounded-pill bg-brand"
          >
            <Ionicons name="call" size={20} color={colors.onBrand} />
          </Pressable>
          </View>
        </GlassCard>
      ) : null}

      <GlassContainer flat padding={16} radius={RADIUS.md} style={{ marginTop: 12 }}>
        <View className="items-center justify-center" style={{ height: 128 }}>
          <Ionicons name="location" size={30} color={colors.brandInk} />
          <Text numberOfLines={1} className="mt-[8px] font-semibold text-[14px] text-ink">
            {onTheWay ? t('status.courierOnWay') : t('status.courierAssigning')}
          </Text>
          <Text
            numberOfLines={2}
            ellipsizeMode="tail"
            className="mt-[4px] text-center text-[12px] text-muted"
          >
            {t('status.address', { address: order.address })}
          </Text>
        </View>
      </GlassContainer>

      {stage === 'new' ? (
        <Button
          label={t('tracking.cancelTitle')}
          variant="danger"
          size="lg"
          className="mt-[16px]"
          onPress={confirmCancel}
        />
      ) : null}
    </ScrollView>
  );
}
