import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Text } from './Text';

import { formatEta, formatSum } from '../lib/format';
import type { Restaurant } from '../mock/restaurants';
import { useTheme } from '../theme/ThemeContext';
import { useLocaleStore } from '../store/locale';
import { RADIUS } from '../theme/tokens';
import { OpenBadge, useOpenState } from './OpenBadge';
import { openHoursLabel } from './OpeningHours';
import { PressableScale } from './PressableScale';
import { RemoteImage } from './RemoteImage';

/**
 * «Mashhur restoranlar» bloki kartochkasi.
 *
 * rank=1 — katta hero karta (rasm ustida gradient + oq matn, "Eng mashhur"
 * lentasi, oltin medalyon). rank=2/3 — ixcham ustun kartalar (kumush/bronza
 * medalyon, rasm, ochiq/yopiq holati va ish vaqti). Oltin/kumush/bronza
 * ranglari ikkala temada ham rasm ustida o'qiladi, shuning uchun token emas —
 * konstantalar.
 */
type Props = {
  restaurant: Restaurant;
  rank: number;
  onPress?: () => void;
};

type IconName = ComponentProps<typeof Ionicons>['name'];

const MEDALS = [
  { backgroundColor: '#FFB020', color: '#3A2400' },
  { backgroundColor: '#D9DEE6', color: '#2F3B4C' },
  { backgroundColor: '#E59A5F', color: '#3A1F0E' },
];

const ON_PHOTO_GREEN = '#86EFAC';

function RankMedallion({ rank, size = 36 }: { rank: number; size?: number }) {
  const medal = MEDALS[Math.min(rank, MEDALS.length) - 1] ?? MEDALS[0];
  return (
    <View
      style={[
        styles.medallion,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: medal.backgroundColor,
        },
      ]}
    >
      <Text
        className="font-bold"
        maxFontSizeMultiplier={1}
        style={{ color: medal.color, fontSize: size * 0.44, lineHeight: size * 0.52 }}
      >
        {rank}
      </Text>
    </View>
  );
}

function MetaPill({ icon, label }: { icon: IconName; label: string }) {
  return (
    <View style={styles.darkPill}>
      <Ionicons name={icon} size={12} color="#FFFFFF" />
      <Text className="ml-[4px] font-medium text-[12px]" style={{ color: '#FFFFFF' }}>
        {label}
      </Text>
    </View>
  );
}

function FeaturedCard({ restaurant, rank, onPress }: Props) {
  const { t } = useTranslation();
  const { glass } = useTheme();
  const locale = useLocaleStore((state) => state.locale);
  const open = useOpenState(restaurant.schedule);
  const eta = formatEta(restaurant.etaMin, restaurant.etaMax, locale);
  const delivery =
    restaurant.deliveryFee === 0
      ? t('restaurant.freeDelivery')
      : formatSum(restaurant.deliveryFee, locale);

  return (
    <PressableScale
      onPress={onPress}
      accessibilityLabel={`${rank}. ${restaurant.name}`}
      style={{ width: '100%' }}
    >
      <View style={cardShadow(glass.shadowColor, glass.shadowOpacity)}>
        <View style={styles.hero}>
          <RemoteImage uri={restaurant.image} style={StyleSheet.absoluteFill} iconSize={32} />
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(4,8,16,0)', 'rgba(4,8,16,0.55)', 'rgba(4,8,16,0.85)']}
            locations={[0.3, 0.62, 1]}
            style={StyleSheet.absoluteFill}
          />

          <View style={styles.heroTopRow}>
            <View style={styles.hotBadge}>
              <Ionicons name="flame" size={12} color="#FFFFFF" />
              <Text className="ml-[4px] font-bold text-[11px]" style={{ color: '#FFFFFF' }}>
                {t('home.mostPopular')}
              </Text>
            </View>
            <RankMedallion rank={rank} size={38} />
          </View>

          <View style={styles.heroBottom}>
            <View className="flex-row items-center">
              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                className="mr-[6px] flex-1 font-bold text-[20px]"
                style={{ color: '#FFFFFF' }}
              >
                {restaurant.name}
              </Text>
              {restaurant.verified ? (
                <Ionicons name="checkmark-circle" size={17} color={ON_PHOTO_GREEN} />
              ) : null}
            </View>
            <Text numberOfLines={1} className="mt-[2px] text-[13px]" style={styles.onPhotoMuted}>
              {restaurant.cuisine}
            </Text>
            <View className="mt-[10px] flex-row flex-wrap items-center" style={{ gap: 6 }}>
              <OpenBadge open={open.open} tone="onPhoto" />
              <MetaPill icon="time-outline" label={openHoursLabel(open)} />
              <MetaPill icon="timer-outline" label={eta} />
              <MetaPill icon="bicycle-outline" label={delivery} />
            </View>
          </View>
        </View>
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius: RADIUS.lg,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.25)',
              pointerEvents: 'none',
            },
          ]}
        />
      </View>
    </PressableScale>
  );
}

function CompactCard({ restaurant, rank, onPress }: Props) {
  const { t } = useTranslation();
  const { colors, glass } = useTheme();
  const locale = useLocaleStore((state) => state.locale);
  const open = useOpenState(restaurant.schedule);
  const eta = formatEta(restaurant.etaMin, restaurant.etaMax, locale);
  const isFree = restaurant.deliveryFee === 0;
  const delivery = isFree
    ? t('restaurant.freeDelivery')
    : formatSum(restaurant.deliveryFee, locale);

  return (
    <PressableScale
      onPress={onPress}
      accessibilityLabel={`${rank}. ${restaurant.name}`}
      style={{ flex: 1 }}
    >
      <View style={cardShadow(glass.shadowColor, glass.shadowOpacity)}>
        <View
          style={[
            styles.compact,
            { backgroundColor: colors.surface, borderColor: glass.border },
          ]}
        >
          <RemoteImage uri={restaurant.image} style={{ width: '100%', height: 96 }} iconSize={24} />
          <View className="px-[12px] pb-[12px]">
            <View style={{ marginTop: -18, marginBottom: 6 }}>
              <RankMedallion rank={rank} size={34} />
            </View>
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
            <Text numberOfLines={1} className="mt-[2px] text-[12px] text-muted">
              {restaurant.cuisine}
            </Text>
            <View className="mt-[8px] flex-row items-center">
              <OpenBadge open={open.open} size="sm" />
            </View>
            <View className="mt-[5px] flex-row items-center">
              <Ionicons name="time-outline" size={11} color={colors.muted} />
              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                className="ml-[4px] flex-1 text-[11px]"
                style={{ color: open.open ? colors.muted : colors.brandInk }}
              >
                {openHoursLabel(open, true)}
              </Text>
            </View>
            <Text numberOfLines={1} className="mt-[6px] text-[11px] text-muted">
              {eta}
            </Text>
            <Text
              numberOfLines={1}
              className="mt-[2px] text-[10.5px] font-medium"
              style={{ color: isFree ? colors.good : colors.muted }}
            >
              {t('restaurant.deliveryLabel', { price: delivery })}
            </Text>
          </View>
        </View>
      </View>
    </PressableScale>
  );
}

function cardShadow(shadowColor: string, shadowOpacity: number) {
  return {
    borderRadius: RADIUS.lg,
    shadowColor,
    shadowOpacity,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  } as const;
}

export function PopularRestaurantCard({ restaurant, rank, onPress }: Props) {
  return rank === 1 ? (
    <FeaturedCard restaurant={restaurant} rank={rank} onPress={onPress} />
  ) : (
    <CompactCard restaurant={restaurant} rank={rank} onPress={onPress} />
  );
}

const styles = StyleSheet.create({
  medallion: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  hero: {
    height: 190,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: '#1B2740',
  },
  heroTopRow: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  heroBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  hotBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF7A00',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    shadowColor: '#000000',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  darkPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(4,8,16,0.55)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  compact: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  onPhotoMuted: {
    color: 'rgba(255,255,255,0.82)',
  },
});
