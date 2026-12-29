// Separate install and storage from customer production and Restaurant Mode.
// Disable OTA updates to keep the exact reviewed design bundled in the APK.
module.exports = ({ config }) => {
  if (process.env.ZARFOOD_CUSTOMER_PREVIEW !== '1') return config;
  return {
    ...config,
    name: 'ZarFood24 Premium 2.0',
    scheme: 'zarfood24premiumpreview',
    android: { ...config.android, package: 'uz.zarfood24.app.premiumpreview' },
    ios: { ...config.ios, bundleIdentifier: 'uz.zarfood24.app.premiumpreview' },
    updates: { ...config.updates, enabled: false },
  };
};
