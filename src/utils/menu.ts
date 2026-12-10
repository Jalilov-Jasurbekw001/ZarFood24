import { DISHES, type Category, type Dish } from '../mock/restaurants';

/** id bo'yicha taom (savatda faqat id saqlanadi). */
export function findDish(dishId: string): Dish | undefined {
  return DISHES.find((dish) => dish.id === dishId);
}

/** Bitta dona narxi: taom + tanlangan modifierlar. */
export function dishUnitPrice(dishId: string, modifierIds: string[] = []): number {
  const dish = findDish(dishId);
  if (!dish) return 0;
  return dish.modifiers
    .filter((modifier) => modifierIds.includes(modifier.id))
    .reduce((sum, modifier) => sum + modifier.price, dish.price);
}

/** Savat qatoridagi modifierlar nomi. */
export function modifierLabels(dishId: string, modifierIds: string[] = []): string {
  const dish = findDish(dishId);
  if (!dish) return '';
  return dish.modifiers
    .filter((modifier) => modifierIds.includes(modifier.id))
    .map((modifier) => modifier.label)
    .join(', ');
}

export function dishesOfRestaurant(restaurantId: string): Dish[] {
  return DISHES.filter((dish) => dish.restaurantId === restaurantId);
}

/** Menyu bo'limlari: group tartibi mock'dagi tartib bilan bir xil. */
export function groupDishes(dishes: Dish[]): { group: Category; dishes: Dish[] }[] {
  const groups: { group: Category; dishes: Dish[] }[] = [];
  for (const dish of dishes) {
    const existing = groups.find((item) => item.group === dish.group);
    if (existing) existing.dishes.push(dish);
    else groups.push({ group: dish.group, dishes: [dish] });
  }
  return groups;
}
