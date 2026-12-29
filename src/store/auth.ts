import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { authApi, isDemoAuth } from '../api/authApi';
import type {
  AuthUser,
  LoginInput,
  OtpRequestResult,
  ResetPasswordInput,
  VerifyOtpInput,
} from '../auth/types';
import { normalizeIdentifier } from '../auth/validation';
import { restoreVerifiedUser } from '../auth/restoreSession';

/**
 * Auth store.
 *
 * Xotirada faqat `user` va `rememberMe` saqlanadi. Access token HTTP
 * klient modulida (xotirada) turadi va hech qachon diskka yozilmaydi.
 * Refresh token umuman bu yerga kelmaydi — u httpOnly cookie.
 * "Meni eslab qol" o'chirilgan bo'lsa profil ham saqlanmaydi.
 */

type AuthState = {
  user: AuthUser | null;
  rememberMe: boolean;
  status: 'idle' | 'restoring' | 'ready';
  hydrated: boolean;

  login: (input: LoginInput) => Promise<AuthUser>;
  requestOtp: (identifier: string) => Promise<OtpRequestResult>;
  verifyOtp: (input: VerifyOtpInput) => Promise<AuthUser>;
  requestPasswordReset: (identifier: string) => Promise<OtpRequestResult>;
  resetPassword: (input: ResetPasswordInput) => Promise<void>;
  restore: () => Promise<void>;
  logout: () => Promise<void>;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      rememberMe: false,
      status: 'idle',
      hydrated: false,

      login: async (input) => {
        const session = await authApi.login({
          ...input,
          identifier: normalizeIdentifier(input.identifier),
        });
        set({ user: session.user, rememberMe: input.remember, status: 'ready' });
        return session.user;
      },

      requestOtp: async (identifier) => {
        return authApi.requestOtp(normalizeIdentifier(identifier));
      },

      verifyOtp: async (input) => {
        const session = await authApi.verifyOtp({
          ...input,
          identifier: normalizeIdentifier(input.identifier),
        });
        set({ user: session.user, rememberMe: input.remember, status: 'ready' });
        return session.user;
      },

      requestPasswordReset: async (identifier) => {
        return authApi.requestPasswordReset(normalizeIdentifier(identifier));
      },

      resetPassword: async (input) => {
        await authApi.resetPassword({
          ...input,
          identifier: normalizeIdentifier(input.identifier),
        });
      },

      restore: async () => {
        if (get().status === 'restoring') return;
        const { user, rememberMe } = get();
        set({ status: 'restoring', user: null });
        // Demo: eslab qolingan profil bo'lsa sessiya tiklanadi. Live: httpOnly
        // cookie orqali `/auth/refresh` chaqiriladi (profil argumenti kerak emas).
        const remembered = isDemoAuth && rememberMe ? user : null;
        const restoredUser = await restoreVerifiedUser(authApi, remembered);
        // Login/logout jarayoni yangiroq holatni o'rnatgan bo'lsa, uni
        // kechikib kelgan restore natijasi bilan almashtirmaymiz.
        if (get().status === 'restoring') {
          set({ user: restoredUser, status: 'ready' });
        }
      },

      logout: async () => {
        set({ user: null, rememberMe: false, status: 'ready' });
        await authApi.logout();
      },
    }),
    {
      name: 'zarfood24-auth',
      storage: createJSONStorage(() => AsyncStorage),
      // Access/refresh tokenlar bu yerda YO'Q. Faqat profil (eslab qolinsa).
      partialize: (state) => ({
        rememberMe: state.rememberMe,
        user: state.rememberMe ? state.user : null,
      }),
      onRehydrateStorage: () => () => {
        useAuthStore.setState({ hydrated: true });
      },
    },
  ),
);
