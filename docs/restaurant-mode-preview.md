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
Native SafeAreaView, ScrollView, Pressable, accessible native-layout switch, TextInput, native vector icons, local images, flexible layout, shared palette, light/dark theme, no new dependencies or remote image fetches. No web HTML or CSS in restaurant UI. The provided Stitch screens are adapted into local state views; existing customer navigator is unchanged. A production routing migration to Expo Router is not part of this isolated preview.

Dashboard, orders (new/active/history, incoming notification detail), accept/reject dialog, preparation checklist/timer, manual taxi dispatch, two-sided completion, menu availability, demo reports, notifications and profile are implemented. State resets on restart. The customer confirmation preview button is not a restaurant permission; production customer confirmation must be separately authorized on the backend.

## Stitch reference fidelity pass
The original 15 provided screenshots and their design-system document are used as the visual reference. Shared color, type, spacing, radii, status and Material icon tokens are in `ui.tsx`. Dedicated order-stage components are in `OrderVisuals.tsx`; dashboard, menu, sales, notifications and settings are in `BusinessScreens.tsx`. The screen coordinator and accept/reject modal variants are in `RestaurantPreview.tsx`.

- Core reference details: dashboard inline latest-order panel, active badge counts, three-way new-order controls, orange/green/blue stage actions, dark incoming alert, bottom accept sheet, centered rejection card, date/time and #ZF order labels, preparation progress and checkbox rows, taxi notice, dual confirmation cards, horizontal filters, compact menu cards and original supplied thumbnail crops, weekly column chart and profile settings.
- Demo amounts and counts reflect sample orders rather than pretending to be production records. The report explicitly labels its illustrative historic data. Profile authentication, Russian localization and other backend actions are deferred. The UI uses responsive native layout instead of fixed screenshot coordinates and does not introduce new dependencies.
- On an actual phone inspect each screen at normal and enlarged font sizes, dark/light mode, Android gestures and three-button navigation, keyboard with both modals, small screen width, and status transitions. The demo customer confirmation is never a restaurant permission in production.

## Release gate
Run `npx tsc --noEmit`, `npm run lint`, `npm test`, and Android bundle export.
Before production, test signed APK on real Android phones (small screen, large fonts, gesture navigation, dark mode, keyboard, back button, slow devices), and test the actual backend with restaurant-scoped access control, admin-only prices, server-side order transitions, server timestamps, customer-side confirmation, notifications, offline/retry handling, and auditing. Preview data and preview controls must not ship in the production business mode.
