import type {
  AuthApi,
  AuthSession,
  AuthUser,
  LoginInput,
  OtpRequestResult,
  ResetPasswordInput,
  VerifyOtpInput,
} from '../auth/types';
import { DemoAuthBackend } from './demoAuth';
import { HAS_LIVE_API, apiRequest, refreshAccessToken, setAccessToken } from './http';

/**
 * Auth endpointlari. `EXPO_PUBLIC_API_URL` berilgan bo'lsa haqiqiy serverga
 * (`live`), aks holda demo backendga (`demo`) ishlaydi. Ekranlar farqni
 * bilmaydi — faqat `isDemoAuth` bayrog'i demo izohini ko'rsatish uchun.
 *
 * Server shartnomasi:
 *   POST /auth/login            { identifier, password, remember }
 *   POST /auth/otp/request      { identifier }
 *   POST /auth/otp/verify       { identifier, code, remember }
 *   POST /auth/password/forgot  { identifier }
 *   POST /auth/password/reset   { identifier, code, password }
 *   POST /auth/refresh          (httpOnly cookie)
 *   POST /auth/logout           (httpOnly cookie)
 *   GET  /auth/csrf
 * Barcha javoblar: { user, accessToken, expiresIn } yoki { code, retryAfterSec? }.
 */

const liveApi: AuthApi = {
  mode: 'live',

  async login(input: LoginInput): Promise<AuthSession> {
    const session = await apiRequest<AuthSession>('/auth/login', { body: input });
    setAccessToken(session.accessToken);
    return session;
  },

  async requestOtp(identifier: string): Promise<OtpRequestResult> {
    const result = await apiRequest<OtpRequestResult>('/auth/otp/request', {
      body: { identifier },
    });
    return result;
  },

  async verifyOtp(input: VerifyOtpInput): Promise<AuthSession> {
    const session = await apiRequest<AuthSession>('/auth/otp/verify', { body: input });
    setAccessToken(session.accessToken);
    return session;
  },

  async requestPasswordReset(identifier: string): Promise<OtpRequestResult> {
    return apiRequest<OtpRequestResult>('/auth/password/forgot', { body: { identifier } });
  },

  async resetPassword(input: ResetPasswordInput): Promise<void> {
    await apiRequest<void>('/auth/password/reset', { body: input });
  },

  async refresh(): Promise<AuthSession | null> {
    return refreshAccessToken();
  },

  async logout(): Promise<void> {
    try {
      await apiRequest<void>('/auth/logout', { method: 'POST', auth: true });
    } catch {
      // Serverga yetib bormasa ham lokal sessiya tozalanadi.
    }
    setAccessToken(null);
  },
};

/** Demo transport: refresh tokenni "cookie ombori" kabi xotirada ushlaydi. */
const demoBackend = new DemoAuthBackend();
let demoRefreshToken: string | null = null;
const demoDelayMs = 650;

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const demoApi: AuthApi = {
  mode: 'demo',

  async login(input: LoginInput): Promise<AuthSession> {
    await sleep(demoDelayMs);
    const issued = demoBackend.login(input);
    demoRefreshToken = issued.refreshToken;
    return issued.session;
  },

  async requestOtp(identifier: string): Promise<OtpRequestResult> {
    await sleep(demoDelayMs);
    return demoBackend.requestOtp(identifier);
  },

  async verifyOtp(input: VerifyOtpInput): Promise<AuthSession> {
    await sleep(demoDelayMs);
    const issued = demoBackend.verifyOtp(input);
    demoRefreshToken = issued.refreshToken;
    return issued.session;
  },

  async requestPasswordReset(identifier: string): Promise<OtpRequestResult> {
    await sleep(demoDelayMs);
    return demoBackend.requestPasswordReset(identifier);
  },

  async resetPassword(input: ResetPasswordInput): Promise<void> {
    await sleep(demoDelayMs);
    demoBackend.resetPassword(input);
    demoRefreshToken = null;
  },

  async refresh(rememberedUser?: AuthUser | null): Promise<AuthSession | null> {
    await sleep(150);
    try {
      if (demoRefreshToken) {
        const issued = demoBackend.refresh(demoRefreshToken);
        demoRefreshToken = issued.refreshToken;
        return issued.session;
      }
      // Sahifa qayta yuklangan bo'lsa "cookie" yo'q; "Meni eslab qol"
      // tanlangan bo'lsa demo shu profildan yangi sessiya ochadi.
      if (rememberedUser) {
        const issued = demoBackend.restore(rememberedUser);
        demoRefreshToken = issued.refreshToken;
        return issued.session;
      }
      return null;
    } catch {
      demoRefreshToken = null;
      return null;
    }
  },

  async logout(): Promise<void> {
    await sleep(120);
    demoBackend.logout(demoRefreshToken);
    demoRefreshToken = null;
  },
};

export const authApi: AuthApi = HAS_LIVE_API ? liveApi : demoApi;
export const isDemoAuth = !HAS_LIVE_API;
