import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { DISHES, RESTAURANTS } from '../mock/restaurants';
import { useCartStore } from './cart';

export type OrderStage = 'new' | 'cooking' | 'on_the_way' | 'delivered';

export type OrderLine = {
  dishId: string;
  name: string;
  qty: number;
  unitPrice: number;
  modifiers: string[];
};

export type Order = {
  id: string;
  placedAt: number;
  stage: OrderStage;
  lines: OrderLine[];
  itemsTotal: number;
  deliveryFee: number;
  total: number;
  address: string;
  phone: string;
  comment: string;
  payMethod: 'cash' | 'card';
  /** Karta to'lovida oxirgi 4 raqam (Confirmation'da ko'rsatiladi). */
  cardLast4: string;
  etaMinutes: number;
  /** Eski (5-bosqichdan oldingi) buyurtmalarda bo'lmasligi mumkin. */
  restaurantId?: string;
  restaurantName?: string;
};

export type PlaceOrderInput = Omit<
  Order,
  'id' | 'placedAt' | 'stage' | 'etaMinutes'
>;

type OrdersState = {
  orders: Order[];
  activeOrderId: string | null;
  placeOrder: (input: PlaceOrderInput) => string;
  advanceStage: (id: string) => void;
  cancelOrder: (id: string) => void;
  setActiveOrder: (id: string | null) => void;
};

export const STAGES: OrderStage[] = ['new', 'cooking', 'on_the_way', 'delivered'];

function resolveRestaurant(input: PlaceOrderInput): {
  restaurantId?: string;
  restaurantName?: string;
} {
  const cartRestaurantId = useCartStore.getState().restaurantId;
  const dishRestaurantId = input.lines
    .map((line) => DISHES.find((dish) => dish.id === line.dishId)?.restaurantId)
    .find((id): id is string => Boolean(id));

  const restaurantId = input.restaurantId ?? cartRestaurantId ?? dishRestaurantId;
  const restaurantName =
    input.restaurantName ??
    (restaurantId
      ? RESTAURANTS.find((restaurant) => restaurant.id === restaurantId)?.name
      : undefined);

  return { restaurantId, restaurantName };
}

function makeOrderId(existing: Order[]): string {
  let candidate = '';
  do {
    candidate = `ZF-${Math.floor(1000 + Math.random() * 9000)}`;
  } while (existing.some((order) => order.id === candidate));
  return candidate;
}

export const useOrdersStore = create<OrdersState>()(
  persist(
    (set, get) => ({
      orders: [],
      activeOrderId: null,

      placeOrder: (input) => {
        const orders = get().orders;
        const order: Order = {
          ...input,
          ...resolveRestaurant(input),
          id: makeOrderId(orders),
          placedAt: Date.now(),
          stage: 'new',
          etaMinutes: 25 + Math.floor(Math.random() * 11),
        };
        set({ orders: [order, ...orders], activeOrderId: order.id });
        return order.id;
      },

      advanceStage: (id) => {
        set({
          orders: get().orders.map((order) => {
            if (order.id !== id) return order;
            const index = STAGES.indexOf(order.stage);
            const next = STAGES[Math.min(index + 1, STAGES.length - 1)];
            return next === order.stage ? order : { ...order, stage: next };
          }),
        });
      },

      cancelOrder: (id) => {
        const { orders, activeOrderId } = get();
        const target = orders.find((order) => order.id === id);
        if (!target || target.stage !== 'new') return;
        set({
          orders: orders.filter((order) => order.id !== id),
          activeOrderId: activeOrderId === id ? null : activeOrderId,
        });
      },

      setActiveOrder: (id) => set({ activeOrderId: id }),
    }),
    {
      name: 'zf-orders',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

/** activeOrderId bo'yicha joriy buyurtma. */
export const selectActiveOrder = (state: OrdersState): Order | undefined =>
  state.activeOrderId
    ? state.orders.find((order) => order.id === state.activeOrderId)
    : undefined;
