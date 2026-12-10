import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type OnboardingState = {
  /** Splash/Onboarding ko'rilganmi — faqat birinchi ishga tushirishda ko'rsatiladi. */
  seen: boolean;
  /** AsyncStorage'dan qiymat o'qib bo'lindi (navigatsiya shu paytgacha kutadi). */
  hydrated: boolean;
  complete: () => void;
};

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      seen: false,
      hydrated: false,
      complete: () => set({ seen: true }),
    }),
    {
      name: 'zarfood24-onboarding',
      storage: createJSONStorage(() => AsyncStorage),
      // `hydrated` saqlanmaydi — har ishga tushirishda qaytadan hisoblanadi.
      partialize: (state) => ({ seen: state.seen }),
      onRehydrateStorage: () => () => {
        useOnboardingStore.setState({ hydrated: true });
      },
    },
  ),
);
