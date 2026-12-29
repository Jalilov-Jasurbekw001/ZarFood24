# ZarFood24 Business — native design preview

This is a **demo UI**, not a live restaurant login or production backend. It consumes only local fixtures. No customer accounts, orders, prices or server data are changed.

## Android phone preview
- With the current Expo SDK-compatible Expo Go installed, start Metro in this branch:
  - Windows PowerShell: `$env:EXPO_PUBLIC_RESTAURANT_PREVIEW="1"; npx expo start -c`
  - Git Bash/macOS/Linux: `EXPO_PUBLIC_RESTAURANT_PREVIEW=1 npx expo start -c`
- Scan the QR with an Android phone on the same network.
- A standalone installable APK requires EAS credentials and build access: `npx eas-cli@latest build --platform android --profile restaurant-preview`.
- The APK uses `uz.zarfood24.app.restaurantpreview` and disables OTA updates; it does not overwrite the customer app. The default customer configuration is unchanged.
- To return to normal development, stop Metro, clear the environment flag (PowerShell: `Remove-Item Env:EXPO_PUBLIC_RESTAURANT_PREVIEW`; Git Bash: `unset EXPO_PUBLIC_RESTAURANT_PREVIEW`), and restart Metro.

## Design
Native SafeAreaView, ScrollView, Pressable, Switch, TextInput, native vector icons, local images, flexible layout, shared palette, light/dark theme, no new dependencies or remote image fetches. No web HTML or CSS in restaurant UI. The provided Stitch screens are adapted into local state views; existing customer navigator is unchanged. A production routing migration to Expo Router is not part of this isolated preview.

Dashboard, orders (new/active/history, incoming notification detail), accept/reject dialog, preparation checklist/timer, manual taxi dispatch, two-sided completion, menu availability, demo reports, notifications and profile are implemented. State resets on restart. The customer confirmation preview button is not a restaurant permission; production customer confirmation must be separately authorized on the backend.

## Release gate
Run `npx tsc --noEmit`, `npm run lint`, `npm test`, and Android bundle export.
Before production, test signed APK on real Android phones (small screen, large fonts, gesture navigation, dark mode, keyboard, back button, slow devices), and test the actual backend with restaurant-scoped access control, admin-only prices, server-side order transitions, server timestamps, customer-side confirmation, notifications, offline/retry handling, and auditing. Preview data and preview controls must not ship in the production business mode.
