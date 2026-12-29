import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { formatEta, formatSum } from '../lib/format';
import type { Restaurant } from '../mock/restaurants';
import { useLocaleStore } from '../store/locale';
import { useTheme } from '../theme/ThemeContext';
import { OpenBadge, useOpenState } from './OpenBadge';
import { RemoteImage } from './RemoteImage';
import { RestaurantCard } from './RestaurantCard';
import { Text } from './Text';

type Props = { restaurant: Restaurant; rank: number; onPress?: () => void };
export function PopularRestaurantCard({ restaurant, rank, onPress }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const locale = useLocaleStore((state) => state.locale);
  const open = useOpenState(restaurant.schedule);
  if (rank !== 1) return <RestaurantCard restaurant={restaurant} variant="row" onPress={onPress} />;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={restaurant.name}
      style={({ pressed }) => ({ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 24, overflow: 'hidden', opacity: pressed ? 0.92 : 1 })}>
      <View>
        <RemoteImage uri={restaurant.image} style={{ width: '100%', height: 175 }} iconSize={32} />
        <View style={{ position: 'absolute', bottom: 12, left: 12 }}>
          <OpenBadge open={open.open} />
        </View>
      </View>
      <View style={{ padding: 16, gap: 8 }}>
        <View className="flex-row items-center">
          <Text className="flex-1 font-bold text-[19px] text-ink">{restaurant.name}</Text>
          {restaurant.verified ? <Ionicons name="checkmark-circle" size={18} color={colors.good} /> : null}
        </View>
        <Text className="text-[13px] text-muted">{restaurant.cuisine}</Text>
        <View className="flex-row items-center flex-wrap" style={{ gap: 12 }}>
          <View className="flex-row items-center" style={{ gap: 5 }}>
            <Ionicons name="time-outline" size={16} color={colors.brandInk} />
            <Text className="font-medium text-[13px] text-ink">{formatEta(restaurant.etaMin, restaurant.etaMax, locale)}</Text>
          </View>
          <View className="flex-row items-center" style={{ gap: 5 }}>
            <Ionicons name="bicycle-outline" size={16} color={colors.brandInk} />
            <Text className="font-medium text-[13px] text-ink">{restaurant.deliveryFee === 0 ? t('restaurant.freeDelivery') : formatSum(restaurant.deliveryFee, locale)}</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}
