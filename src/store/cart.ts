import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type CartLine = {
  lineId: string;
  dishId: string;
  qty: number;
  modifierIds: string[];
};

/** cart.ts mock'ga bog'lanmasligi uchun faqat kerakli maydonlar. */
export type CartDish = { id: string; restaurantId: string };

export type AddLineResult = { cleared: boolean };

export const MAX_LINE_QTY = 20;

type CartState = {
  lines: CartLine[];
  restaurantId: string | null;
  addLine: (dish: CartDish, modifierIds?: string[]) => AddLineResult;
  setQty: (lineId: string, qty: number) => void;
  removeLine: (lineId: string) => void;
  clear: () => void;
};

export function makeLineId(dishId: string, modifierIds: string[] = []): string {
  return `${dishId}:${[...modifierIds].sort().join(',')}`;
}

export function findLine(
  lines: CartLine[],
  dishId: string,
  modifierIds: string[] = [],
): CartLine | undefined {
  const lineId = makeLineId(dishId, modifierIds);
  return lines.find((line) => line.lineId === lineId);
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      restaurantId: null,

      addLine: (dish, modifierIds = []) => {
        const { lines, restaurantId } = get();
        const switching = restaurantId !== null && restaurantId !== dish.restaurantId;
        const baseLines = switching ? [] : lines;
        const lineId = makeLineId(dish.id, modifierIds);
        const existing = baseLines.find((line) => line.lineId === lineId);

        const nextLines = existing
          ? baseLines.map((line) =>
              line.lineId === lineId
                ? { ...line, qty: Math.min(line.qty + 1, MAX_LINE_QTY) }
                : line,
            )
          : [
              ...baseLines,
              { lineId, dishId: dish.id, qty: 1, modifierIds: [...modifierIds].sort() },
            ];

        set({ lines: nextLines, restaurantId: dish.restaurantId });
        return { cleared: switching };
      },

      setQty: (lineId, qty) => {
        if (qty <= 0) {
          set({ lines: get().lines.filter((line) => line.lineId !== lineId) });
          return;
        }
        set({
          lines: get().lines.map((line) =>
            line.lineId === lineId
              ? { ...line, qty: Math.min(qty, MAX_LINE_QTY) }
              : line,
          ),
        });
      },

      removeLine: (lineId) =>
        set({ lines: get().lines.filter((line) => line.lineId !== lineId) }),

      clear: () => set({ lines: [], restaurantId: null }),
    }),
    {
      name: 'zarfood24-cart',
      storage: createJSONStorage(() => AsyncStorage),
      // Faqat lines + restaurantId saqlanadi; narxlar har safar DISHES'dan olinadi.
      partialize: (state) => ({ lines: state.lines, restaurantId: state.restaurantId }),
    },
  ),
);

/** Bitta dona narxini beruvchi funksiya (mock import qilinmaydi). */
export type UnitPriceFn = (dishId: string, modifierIds: string[]) => number;

type CartSlice = Pick<CartState, 'lines'>;

/** count(): barcha qatorlar qty yig'indisi. */
export const selectCount = (state: CartSlice): number =>
  state.lines.reduce((sum, line) => sum + line.qty, 0);

/** itemsTotal(): taomlar summasi. */
export const selectItemsTotal = (state: CartSlice, unitPrice: UnitPriceFn): number =>
  state.lines.reduce(
    (sum, line) => sum + unitPrice(line.dishId, line.modifierIds) * line.qty,
    0,
  );

/** Restoran ko'rsatilmagan bo'lsa ishlatiladigan standart yetkazish narxi. */
export const DEFAULT_DELIVERY_FEE = 8000;

/** Shu summadan boshlab yetkazish bepul. */
export const FREE_DELIVERY_FROM = 150000;

/**
 * deliveryFee(restaurant): savat bo'sh bo'lsa 0; itemsTotal >= 150 000 bo'lsa bepul;
 * restoran berilmasa standart 8 000. unitPrice berilmasa bepul chegara hisoblanmaydi.
 */
export const selectDeliveryFee = (
  state: CartSlice,
  restaurant: { deliveryFee: number } | null,
  unitPrice?: UnitPriceFn,
): number => {
  if (state.lines.length === 0) return 0;
  if (unitPrice && selectItemsTotal(state, unitPrice) >= FREE_DELIVERY_FROM) return 0;
  return restaurant ? restaurant.deliveryFee : DEFAULT_DELIVERY_FEE;
};

/** total(restaurant): taomlar + yetkazish. */
export const selectTotal = (
  state: CartSlice,
  restaurant: { deliveryFee: number } | null,
  unitPrice: UnitPriceFn,
): number =>
  selectItemsTotal(state, unitPrice) + selectDeliveryFee(state, restaurant, unitPrice);
