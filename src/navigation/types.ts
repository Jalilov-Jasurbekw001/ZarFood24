import type { Category } from '../mock/restaurants';

export type RootStackParamList = {
  Onboarding: undefined;
  Login: undefined;
  Register: undefined;
  ForgotPassword: { identifier?: string } | undefined;
  Tabs: undefined;
  Restaurants: { category?: Category } | undefined;
  Restaurant: { restaurantId: string };
  Checkout: undefined;
  Payment: undefined;
  Confirmation: { orderId: string };
  Tracking: { orderId: string };
};

export type TabParamList = {
  Home: undefined;
  Search: undefined;
  Orders: undefined;
  Profile: undefined;
};
