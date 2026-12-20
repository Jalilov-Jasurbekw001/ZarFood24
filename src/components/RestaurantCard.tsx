import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { Text } from './Text';

import { formatEta, formatNumber, formatSum } from '../lib/format';
import type { Restaurant } from '../mock/restaurants';
import { useLocaleStore } from '../store/locale';
import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import { GlassCard } from './GlassContainer';
import { OpenBadge, useOpenState } from './OpenBadge';
import { openHoursLabel } from './OpeningHours';
import { PressableScale } from './PressableScale';
import { RemoteImage } from './RemoteImage';

type Props = {
  restaurant: Restaurant;
  onPress?: () => void;
  variant?: 'grid' | 'row';
};

export function RestaurantCard({ restaurant, onPress, variant = 'grid' }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const locale = useLocaleStore((state) => state.locale);
  const open = useOpenState(restaurant.schedule);
  const eta = formatEta(restaurant.etaMin, restaurant.etaMax, locale);
  const delivery =
    restaurant.deliveryFee === 0
      ? t('restaurant.freeDelivery')
      : formatNumber(restaurant.deliveryFee);
  const hoursColor = open.open ? colors.muted : colors.brandInk;

  if (variant === 'row') {
    return (
      <PressableScale onPress={onPress} accessibilityLabel={restaurant.name}>
        <GlassCard padding={8} shadow flat>
          <View className="flex-row items-center">
            <RemoteImage
              uri={restaurant.image}
              style={{ width: 72, height: 72, borderRadius: RADIUS.md }}
              iconSize={20}
            />
            <View className="ml-[16px] flex-1">
              <View className="flex-row items-center">
                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  className="mr-[4px] flex-1 font-semibold text-[15px] text-ink"
                >
                  {restaurant.name}
                </Text>
                {restaurant.verified ? (
                  <Ionicons name="checkmark-circle" size={14} color={colors.good} />
                ) : null}
              </View>
              <View className="mt-[4px] flex-row items-center">
                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  className="mr-[8px] flex-1 text-[13px] text-muted"
                >
                  {restaurant.cuisine}
                </Text>
                <OpenBadge open={open.open} size="sm" />
              </View>
              <View className="mt-[4px] flex-row items-center">
                <Ionicons name="time-outline" size={11} color={colors.muted} />
                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  className="ml-[4px] flex-1 text-[12px]"
                  style={{ color: hoursColor }}
                >
                  {openHoursLabel(open)}
                </Text>
              </View>
              <View className="mt-[3px] flex-row flex-wrap items-center">
                <Text numberOfLines={1} className="text-[12px] text-muted">
                  {eta}
                </Text>
                <Text className="mx-[4px] text-[12px] text-muted">{'·'}</Text>
                <Text numberOfLines={1} className="text-[12px] text-muted">
                  {t('restaurant.minOrder', {
                    price: formatSum(restaurant.minOrder, locale),
                  })}
                </Text>
              </View>
            </View>
          </View>
        </GlassCard>
      </PressableScale>
    );
  }

  return (
    <PressableScale onPress={onPress} style={{ width: 216 }} accessibilityLabel={restaurant.name}>
      <GlassCard padding={0} shadow flat>
        <RemoteImage
          uri={restaurant.image}
          style={{ width: '100%', height: 120 }}
          iconSize={24}
        />
        <View className="px-[16px] py-[16px]">
          <View className="flex-row items-center">
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              className="mr-[4px] flex-1 font-semibold text-[15px] text-ink"
            >
              {restaurant.name}
            </Text>
            {restaurant.verified ? (
              <Ionicons name="checkmark-circle" size={14} color={colors.good} />
            ) : null}
          </View>
          <View className="mt-[8px] flex-row items-center justify-between">
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              className="mr-[8px] flex-1 text-[13px] text-muted"
            >
              {restaurant.cuisine}
            </Text>
            <OpenBadge open={open.open} size="sm" />
          </View>
          <View className="mt-[6px] flex-row items-center">
            <Ionicons name="time-outline" size={12} color={colors.muted} />
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              className="ml-[4px] flex-1 text-[12px]"
              style={{ color: hoursColor }}
            >
              {openHoursLabel(open)}
            </Text>
          </View>
          <Text
            numberOfLines={2}
            ellipsizeMode="tail"
            className="mt-[6px] text-[13px] text-muted"
          >
            {`${eta} · ${t('restaurant.deliveryLabel', { price: delivery })}`}
          </Text>
        </View>
      </GlassCard>
    </PressableScale>
  );
}
