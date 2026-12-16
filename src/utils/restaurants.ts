import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import type { Category, Restaurant } from '../mock/restaurants';

type IconName = ComponentProps<typeof Ionicons>['name'];

/** Kategoriya doiralari uchun ikonkalar. */
export const CATEGORY_ICONS: Record<Category, IconName> = {
  milliy: 'restaurant-outline',
  fastfood: 'fast-food-outline',
  shirinlik: 'ice-cream-outline',
  ichimlik: 'cafe-outline',
};

/** «Barchasi» chip ikonkasi. */
export const ALL_CATEGORIES_ICON: IconName = 'apps-outline';

/** Restoran shu kategoriyaga kiradimi. */
export function isInCategory(restaurant: Restaurant, category: Category): boolean {
  return restaurant.categories.includes(category);
}

/** Kategoriya bo'yicha filtr. `null` — barcha restoranlar. */
export function filterByCategory(
  restaurants: Restaurant[],
  category: Category | null,
): Restaurant[] {
  if (!category) return restaurants;
  return restaurants.filter((restaurant) => isInCategory(restaurant, category));
}

/** Mashhurlik tartibi: reyting, keyin sharhlar soni. */
export function sortByPopularity(restaurants: Restaurant[]): Restaurant[] {
  return [...restaurants].sort(
    (a, b) => b.rating - a.rating || b.reviews - a.reviews || a.name.localeCompare(b.name),
  );
}

/** Bosh sahifadagi «Mashhur restoranlar» bloki uchun eng mashhur `count` ta restoran. */
export function getTopRestaurants(restaurants: Restaurant[], count: number = 3): Restaurant[] {
  return sortByPopularity(restaurants).slice(0, count);
}
