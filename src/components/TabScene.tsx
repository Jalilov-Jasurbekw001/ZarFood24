import { useIsFocused } from '@react-navigation/native';
import type { ReactNode } from 'react';
import { View } from 'react-native';

/**
 * Tab ekranlarining tashqi qobig'i (`screenLayout` orqali ulanadi).
 *
 * Web'da nofaol tab ekranlari DOM'da qoladi: absolut joylashgan, `zIndex: -1`,
 * `pointerEvents: none`. Ekranlar esa shaffof — shuning uchun oldingi tab
 * orqadan ko'rinib turadi. `react-native-screens` buni web'da yashirmaydi.
 *
 * Fokusda bo'lmagan ekranni `opacity: 0` bilan yashiramiz. Bu animatsiya
 * sozlamasiga bog'liq emas — "reduce motion" yoqilganda ham ishlaydi.
 */
export function TabScene({ children }: { children: ReactNode }) {
  const focused = useIsFocused();

  return <View style={{ flex: 1, opacity: focused ? 1 : 0 }}>{children}</View>;
}
