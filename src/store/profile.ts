import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type ProfileState = {
  name: string;
  phone: string;
  setName: (name: string) => void;
  setPhone: (phone: string) => void;
};

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      // Bo'sh ism ekranda `profile.guestName` bilan ko'rsatiladi (til bo'yicha).
      name: '',
      phone: '',
      setName: (name) => set({ name }),
      setPhone: (phone) => set({ phone }),
    }),
    {
      name: 'zf-profile',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
