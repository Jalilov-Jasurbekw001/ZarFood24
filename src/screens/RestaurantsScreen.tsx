import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, ScrollView, View } from 'react-native';
import { Text } from '../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '../components/Chip';
import { EmptyState } from '../components/EmptyState';
import { RestaurantCard } from '../components/RestaurantCard';
import { light } from '../lib/haptics';
import { CATEGORIES, RESTAURANTS, type Category } from '../mock/restaurants';
import type { RootStackParamList } from '../navigation/types';
import {
  ALL_CATEGORIES_ICON,
  CATEGORY_ICONS,
  filterByCategory,
  sortByPopularity,
} from '../utils/restaurants';

type Props = NativeStackScreenProps<RootStackParamList, 'Restaurants'>;

/** Barcha restoranlar: kategoriya filtri + to'liq ro'yxat. */
export function RestaurantsScreen({ route, navigation }: Props) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [activeCategory, setActiveCategory] = useState<Category | null>(
    route.params?.category ?? null,
  );

  const data = useMemo(
    () => sortByPopularity(filterByCategory(RESTAURANTS, activeCategory)),
    [activeCategory],
  );

  const selectCategory = (category: Category | null) => {
    light();
    setActiveCategory(category);
  };

  return (
    <View className="flex-1">
      <ScrollView overScrollMode="never"
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0, flexShrink: 0 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, gap: 10 }}
      >
        <Chip
          label={t('home.allCategories')}
          icon={ALL_CATEGORIES_ICON}
          active={activeCategory === null}
          onPress={() => selectCategory(null)}
        />
        {CATEGORIES.map((category) => (
          <Chip
            key={category}
            label={t(`categories.${category}`)}
            icon={CATEGORY_ICONS[category]}
            active={activeCategory === category}
            onPress={() => selectCategory(category)}
          />
        ))}
      </ScrollView>

      <FlatList overScrollMode="never"
        data={data}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 32 + insets.bottom,
          gap: 12,
        }}
        ListHeaderComponent={
          <Text className="text-[13px] text-muted">
            {t('restaurants.count', { count: data.length })}
          </Text>
        }
        ListEmptyComponent={
          <EmptyState
            icon="storefront-outline"
            title={t('restaurants.emptyTitle')}
            text={t('restaurants.emptyText')}
            actionLabel={t('restaurants.showAll')}
            onAction={() => selectCategory(null)}
          />
        }
        renderItem={({ item }) => (
          <RestaurantCard
            restaurant={item}
            variant="row"
            onPress={() => navigation.navigate('Restaurant', { restaurantId: item.id })}
          />
        )}
      />
    </View>
  );
}
