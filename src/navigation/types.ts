export type RootStackParamList = {
  Onboarding: undefined;
  Tabs: undefined;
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
