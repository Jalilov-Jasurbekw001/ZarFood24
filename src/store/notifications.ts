import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type NotificationsState = {
  /** O'qilgan bildirishnomalar id'lari. */
  readIds: string[];
  markRead: (id: string) => void;
  markAllRead: (ids: string[]) => void;
};

export const useNotificationsStore = create<NotificationsState>()(
  persist(
    (set, get) => ({
      readIds: [],
      markRead: (id) => {
        if (get().readIds.includes(id)) return;
        set({ readIds: [...get().readIds, id] });
      },
      markAllRead: (ids) => {
        const merged = new Set([...get().readIds, ...ids]);
        set({ readIds: [...merged] });
      },
    }),
    {
      name: 'zarfood24-notifications',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ readIds: state.readIds }),
    },
  ),
);
