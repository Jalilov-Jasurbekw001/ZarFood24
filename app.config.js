// The demo has a different native identity and no OTA updates, so it never
// replaces the real customer app or receives its production update channel.
module.exports = ({ config }) => {
  if (process.env.EXPO_PUBLIC_RESTAURANT_PREVIEW !== "1") return config;
  return {
    ...config,
    name: "ZarFood24 Business Preview",
    scheme: "zarfood24restaurantpreview",
    android: {
      ...config.android,
      package: "uz.zarfood24.app.restaurantpreview",
    },
    ios: {
      ...config.ios,
      bundleIdentifier: "uz.zarfood24.app.restaurantpreview",
    },
    updates: { ...config.updates, enabled: false },
  };
};
