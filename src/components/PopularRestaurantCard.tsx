import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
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
 * lentasi). rank=2/3 — to'liq kenglikdagi qator kartalar: chapda rasm va
 * ochiq rasm, o'ngda mashhurlik belgisi, nom, oshxona, holat va yetkazish.
 * Faqat birinchi o'rinda oltin medal saqlanadi.
 */
type Props = {
  restaurant: Restaurant;
  rank: number;
  onPress?: () => void;
};

type IconName = ComponentProps<typeof Ionicons>['name'];

const FIRST_MEDAL = {
  colors: ['#FFE79A', '#FFB020', '#E58B00'] as const,
  color: '#3A2400',
  glow: '#FFB020',
  crown: '#FFD666',
};

const ON_PHOTO_GREEN = '#86EFAC';

/**
 * Premial reyting medalyoni: metall gradient, ikki qatlamli halqa va
 * yuqori chetida toj nishoni (restoran "TOP" darajada ekanini bildiradi).
 */
function FirstPlaceMedallion({ size = 36 }: { size?: number }) {
  const medal = FIRST_MEDAL;
  const radius = size / 2;
  const crownSize = Math.max(13, Math.round(size * 0.45));
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={[
          styles.medallion,
          {
            width: size,
            height: size,
            borderRadius: radius,
            shadowColor: medal.glow,
          },
        ]}
      >
        <LinearGradient
          colors={medal.colors}
          locations={[0, 0.55, 1]}
          start={{ x: 0.1, y: 0 }}
          end={{ x: 0.9, y: 1 }}
          style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
        />
        {/* Yaltiroq qatlam — medalyonga metall effekt beradi. */}
        <LinearGradient
          pointerEvents="none"
          colors={['rgba(255,255,255,0.65)', 'rgba(255,255,255,0)']}
          style={{
            position: 'absolute',
            left: 3,
            right: 3,
            top: 3,
            height: size * 0.42,
            borderRadius: radius,
          }}
        />
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              margin: 2.5,
              borderRadius: radius,
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.5)',
            },
          ]}
        />
        <Text
          className="font-bold"
          maxFontSizeMultiplier={1}
          style={{
            color: medal.color,
            fontSize: size * 0.46,
            lineHeight: size * 0.54,
            textShadowColor: 'rgba(255,255,255,0.35)',
            textShadowOffset: { width: 0, height: 1 },
            textShadowRadius: 1,
          }}
        >
          1
        </Text>
      </View>
      {/* Toj nishoni — medalyonning yuqori chetida. */}
      <View
        pointerEvents="none"
        style={[
          styles.crownBadge,
          {
            width: crownSize + 6,
            height: crownSize + 3,
            borderRadius: (crownSize + 3) / 2,
            left: (size - crownSize - 6) / 2,
            top: -(crownSize + 3) * 0.5,
            shadowColor: medal.glow,
          },
        ]}
      >
        <MaterialCommunityIcons name="crown" size={crownSize} color={medal.crown} />
      </View>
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
            <FirstPlaceMedallion size={40} />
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

function PopularRow({ restaurant, onPress }: Props) {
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
      accessibilityLabel={`${t('home.popularBadge')}: ${restaurant.name}`}
      style={{ width: '100%' }}
    >
      <View style={cardShadow(glass.shadowColor, glass.shadowOpacity)}>
        <View
          style={[
            styles.row,
            { backgroundColor: colors.surface, borderColor: glass.border },
          ]}
        >
          <View style={styles.rowMedia}>
            <RemoteImage uri={restaurant.image} style={StyleSheet.absoluteFill} iconSize={24} />
          </View>

          <View style={styles.rowContent}>
            <View style={styles.rowBadgeLine}>
              <View style={[styles.popularBadge, { backgroundColor: colors.brandSoft }]}>
                <Ionicons name="flame-outline" size={13} color={colors.brandInk} />
                <Text
                  className="font-semibold"
                  style={{ color: colors.brandInk, fontSize: 11, flexShrink: 1 }}
                  numberOfLines={1}
                >
                  {t('home.popularBadge')}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={15} color={colors.muted} />
            </View>
            <View className="flex-row items-start">
              <Text
                numberOfLines={2}
                ellipsizeMode="tail"
                className="mr-[4px] shrink font-semibold text-[15px] text-ink"
              >
                {restaurant.name}
              </Text>
              {restaurant.verified ? (
                <Ionicons
                  name="checkmark-circle"
                  size={14}
                  color={colors.good}
                  style={{ marginTop: 3 }}
                />
              ) : null}
            </View>
            <Text numberOfLines={1} className="mt-[1px] text-[12px] text-muted">
              {restaurant.cuisine}
            </Text>

            <View className="mt-[6px] flex-row flex-wrap items-center" style={{ columnGap: 8, rowGap: 4 }}>
              <OpenBadge open={open.open} size="sm" />
              <View className="flex-row items-center" style={{ maxWidth: '100%', flexShrink: 1 }}>
                <Ionicons name="time-outline" size={11} color={colors.muted} />
                <Text
                  numberOfLines={1}
                  ellipsizeMode="tail"
                  className="ml-[3px] shrink text-[11px]"
                  style={{ color: open.open ? colors.muted : colors.brandInk }}
                >
                  {openHoursLabel(open, true)}
                </Text>
              </View>
            </View>

            <View className="mt-[7px] flex-row flex-wrap items-center" style={{ columnGap: 8, rowGap: 2 }}>
              <View className="flex-row items-center">
                <Ionicons name="timer-outline" size={11} color={colors.muted} />
                <Text numberOfLines={1} className="ml-[3px] text-[11px] text-muted">
                  {eta}
                </Text>
              </View>
              <View className="flex-row items-center">
                <Ionicons
                  name="bicycle-outline"
                  size={11}
                  color={isFree ? colors.good : colors.muted}
                />
                <Text
                  numberOfLines={1}
                  className="ml-[3px] text-[11px]"
                  style={{
                    color: isFree ? colors.good : colors.muted,
                    fontWeight: isFree ? '600' : '400',
                  }}
                >
                  {delivery}
                </Text>
              </View>
            </View>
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
    <PopularRow restaurant={restaurant} rank={rank} onPress={onPress} />
  );
}

const styles = StyleSheet.create({
  medallion: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.88)',
    shadowOpacity: 0.45,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 7,
  },
  crownBadge: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1F1608',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.9)',
    shadowOpacity: 0.4,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 8,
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
  row: {
    flexDirection: 'row',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
    minHeight: 138,
  },
  rowMedia: {
    width: 86,
    margin: 8,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    backgroundColor: '#1B2740',
  },
  rowContent: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
    paddingVertical: 10,
    paddingLeft: 2,
    paddingRight: 12,
  },
  rowBadgeLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
    gap: 4,
  },
  popularBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 7,
    paddingVertical: 3,
    gap: 4,
    flexShrink: 1,
  },
  onPhotoMuted: {
    color: 'rgba(255,255,255,0.82)',
  },
});
