import Ionicons from '@expo/vector-icons/Ionicons';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { ComponentProps } from 'react';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Text } from '../components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '../components/EmptyState';
import { GlassContainer } from '../components/GlassContainer';
import { PressableScale } from '../components/PressableScale';
import { RemoteImage } from '../components/RemoteImage';
import { RestaurantCard } from '../components/RestaurantCard';
import { formatSum } from '../lib/format';
import { light } from '../lib/haptics';
import { CATEGORIES, DISHES, RESTAURANTS, type Category, type Dish, type Restaurant } from '../mock/restaurants';
import type { RootStackParamList, TabParamList } from '../navigation/types';
import { useLocaleStore } from '../store/locale';
import { useTheme } from '../theme/ThemeContext';
import { RADIUS } from '../theme/tokens';
import {
  ALL_CATEGORIES_ICON,
  CATEGORY_ICONS,
  filterByCategory,
  sortByPopularity,
} from '../utils/restaurants';

type IconName = ComponentProps<typeof Ionicons>['name'];

type SearchNav = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'Search'>,
  NativeStackNavigationProp<RootStackParamList>
>;

type Row =
  | { kind: 'restaurant'; key: string; restaurant: Restaurant }
  | { kind: 'dish'; key: string; dish: Dish; restaurantName: string };

/** Ixcham kategoriya pill: ro'yxat ustida joy egallamaydi. */
function CategoryPill({
  label,
  icon,
  active,
  onPress,
}: {
  label: string;
  icon: IconName;
  active: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
    >
      <View
        className="h-[40px] flex-row items-center rounded-pill px-[16px]"
        style={{
          backgroundColor: active ? colors.brand : colors.sunken,
          borderWidth: 1,
          borderColor: active ? colors.brand : colors.line,
        }}
      >
        <Ionicons name={icon} size={15} color={active ? colors.onBrand : colors.ink} />
        <Text
          numberOfLines={1}
          className={`ml-[6px] text-[13px] ${active ? 'font-semibold' : 'font-medium'}`}
          style={{ color: active ? colors.onBrand : colors.ink }}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

/** Taom natijasi: bosilganda restoran menyusi ochiladi. */
function DishRow({
  dish,
  restaurantName,
  onPress,
}: {
  dish: Dish;
  restaurantName: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const locale = useLocaleStore((state) => state.locale);

  return (
    <PressableScale onPress={onPress} accessibilityLabel={dish.name}>
      <GlassContainer flat padding={8} radius={RADIUS.md}>
        <View className="flex-row items-center">
          <RemoteImage
            uri={dish.image}
            style={{ width: 56, height: 56, borderRadius: RADIUS.sm }}
            iconSize={18}
          />
          <View className="ml-[12px] flex-1">
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              className="font-semibold text-[14px] text-ink"
            >
              {dish.name}
            </Text>
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              className="mt-[2px] text-[12px] text-muted"
            >
              {restaurantName}
            </Text>
            <Text numberOfLines={1} className="mt-[4px] font-semibold text-[13px] text-ink">
              {formatSum(dish.price, locale)}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={16} color={colors.muted} />
        </View>
      </GlassContainer>
    </PressableScale>
  );
}

/** Qidiruv: yuqorida qidiruv maydoni + kategoriyalar, pastda natijalar ro'yxati. */
export function SearchScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const navigation = useNavigation<SearchNav>();
  const insets = useSafeAreaInsets();

  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const [activeCategory, setActiveCategory] = useState<Category | null>(null);

  const trimmed = query.trim().toLowerCase();
  const isSearching = trimmed.length > 0;

  const categoryRestaurants = useMemo(
    () => sortByPopularity(filterByCategory(RESTAURANTS, activeCategory)),
    [activeCategory],
  );

  /** Qidiruv: restoran nomi, oshxona turi va kategoriya nomi bo'yicha. */
  const restaurants = useMemo(() => {
    if (!isSearching) return categoryRestaurants;
    return categoryRestaurants.filter((item) => {
      const categoryLabels = item.categories.map((category) =>
        t(`categories.${category}`).toLowerCase(),
      );
      return (
        item.name.toLowerCase().includes(trimmed) ||
        item.cuisine.toLowerCase().includes(trimmed) ||
        categoryLabels.some((label) => label.includes(trimmed))
      );
    });
  }, [categoryRestaurants, isSearching, trimmed, t]);

  /** Qidiruv paytida taomlar ham chiqadi (tanlangan kategoriya ichida). */
  const dishes = useMemo(() => {
    if (!isSearching) return [];
    const allowed = new Set(categoryRestaurants.map((item) => item.id));
    return DISHES.filter(
      (dish) =>
        allowed.has(dish.restaurantId) &&
        (dish.name.toLowerCase().includes(trimmed) ||
          dish.description.toLowerCase().includes(trimmed)),
    );
  }, [categoryRestaurants, isSearching, trimmed]);

  const rows = useMemo<Row[]>(() => {
    const restaurantRows: Row[] = restaurants.map((restaurant) => ({
      kind: 'restaurant',
      key: `r:${restaurant.id}`,
      restaurant,
    }));
    const dishRows: Row[] = dishes.map((dish) => ({
      kind: 'dish',
      key: `d:${dish.id}`,
      dish,
      restaurantName: RESTAURANTS.find((item) => item.id === dish.restaurantId)?.name ?? '',
    }));
    return [...dishRows, ...restaurantRows];
  }, [dishes, restaurants]);

  const selectCategory = useCallback((category: Category | null) => {
    light();
    setActiveCategory(category);
  }, []);

  const clearSearch = useCallback(() => {
    setQuery('');
  }, []);

  const openRestaurant = useCallback(
    (restaurantId: string) => {
      navigation.navigate('Restaurant', { restaurantId });
    },
    [navigation],
  );

  const heading = activeCategory ? t(`categories.${activeCategory}`) : t('search.restaurantsHeading');
  const total = restaurants.length + dishes.length;

  return (
    <View className="flex-1">
      <View style={{ paddingTop: insets.top + 16, paddingHorizontal: 16 }}>
        <Text className="font-bold text-[28px] tracking-[-0.6px] text-ink">{t('search.title')}</Text>
        <Text className="mt-[2px] text-[13px] text-muted">
          {t('home.restaurantsCount', { count: RESTAURANTS.length })}
        </Text>

        <View
          style={{
            marginTop: 16,
            borderRadius: RADIUS.pill,
            borderWidth: 1,
            borderColor: focused ? colors.brand : 'transparent',
          }}
        >
          <GlassContainer
            radius={RADIUS.pill}
            padding={0}
            tint={focused ? colors.brandSoft : undefined}
          >
            <View className="h-[52px] flex-row items-center px-[16px]">
              <Ionicons name="search" size={18} color={focused ? colors.brandInk : colors.muted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder={t('search.placeholder')}
                placeholderTextColor={colors.muted}
                selectionColor={colors.brand}
                cursorColor={colors.brand}
                maxFontSizeMultiplier={1.2}
                className="ml-[8px] flex-1 text-[14px] text-ink"
                style={{ fontFamily: 'Inter_400Regular' }}
                returnKeyType="search"
                accessibilityLabel={t('search.placeholder')}
              />
              {query.length > 0 ? (
                <Pressable
                  onPress={clearSearch}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t('search.clear')}
                  className="h-[32px] w-[32px] items-center justify-center"
                >
                  <Ionicons name="close-circle" size={18} color={colors.muted} />
                </Pressable>
              ) : null}
            </View>
          </GlassContainer>
        </View>
      </View>

      <ScrollView overScrollMode="never"
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        style={{ flexGrow: 0, flexShrink: 0 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, gap: 8 }}
      >
        <CategoryPill
          label={t('search.allCategories')}
          icon={ALL_CATEGORIES_ICON}
          active={activeCategory === null}
          onPress={() => selectCategory(null)}
        />
        {CATEGORIES.map((category) => (
          <CategoryPill
            key={category}
            label={t(`categories.${category}`)}
            icon={CATEGORY_ICONS[category]}
            active={activeCategory === category}
            onPress={() => selectCategory(category)}
          />
        ))}
      </ScrollView>

      <FlatList overScrollMode="never"
        data={rows}
        keyExtractor={(item) => item.key}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 16,
          paddingBottom: 112 + insets.bottom,
          gap: 16,
        }}
        ListHeaderComponent={
          <View className="flex-row items-center justify-between">
            <Text numberOfLines={1} className="flex-1 font-semibold text-[16px] text-ink">
              {isSearching ? t('search.resultsHeading') : heading}
            </Text>
            <Text numberOfLines={1} className="ml-[8px] text-[13px] text-muted">
              {t('search.result', { count: total })}
            </Text>
          </View>
        }
        ListEmptyComponent={
          isSearching ? (
            <EmptyState
              icon="search-outline"
              title={t('search.emptyTitle')}
              text={t('search.emptyText')}
              actionLabel={t('search.clear')}
              onAction={clearSearch}
            />
          ) : (
            <EmptyState
              icon="storefront-outline"
              title={t('search.categoryEmptyTitle')}
              text={t('search.categoryEmptyText')}
              actionLabel={t('search.allCategories')}
              onAction={() => selectCategory(null)}
            />
          )
        }
        renderItem={({ item }) =>
          item.kind === 'dish' ? (
            <DishRow
              dish={item.dish}
              restaurantName={item.restaurantName}
              onPress={() => {
                light();
                openRestaurant(item.dish.restaurantId);
              }}
            />
          ) : (
            <RestaurantCard
              restaurant={item.restaurant}
              variant="row"
              onPress={() => openRestaurant(item.restaurant.id)}
            />
          )
        }
      />
    </View>
  );
}
