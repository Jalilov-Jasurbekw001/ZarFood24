import { Platform } from 'react-native';

import { AuthError, isAuthErrorCode } from '../auth/errors';
import type { AuthSession } from '../auth/types';

/**
 * Markaziy HTTP klient (`live` rejim).
 *
 * Xavfsizlik qoidalari:
 *  - access token faqat modul xotirasida (AsyncStorage'ga yozilmaydi);
 *  - refresh token JS'ga umuman ko'rinmaydi: server uni httpOnly +
 *    Secure + SameSite=Strict cookie sifatida beradi, brauzer/OS cookie
 *    ombori saqlaydi. `credentials: 'include'` har so'rovda uni yuboradi;
 *  - har bir o'zgartiruvchi so'rovda `X-CSRF-Token` yuboriladi
 *    (double-submit: server o'qiy oladigan `zf_csrf` cookie + header);
 *  - 401 da sessiya bir marta yangilanadi (single-flight refresh).
 */

const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');
export const HAS_LIVE_API = API_URL.length > 0;

const REQUEST_TIMEOUT_MS = 15000;
const CSRF_COOKIE = 'zf_csrf';

let accessToken: string | null = null;
let csrfToken: string | null = null;
let refreshPromise: Promise<AuthSession | null> | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

function readCsrfCookie(): string | null {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${CSRF_COOKIE}=([^;]+)`));
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

async function ensureCsrfToken(): Promise<string | null> {
  const fromCookie = readCsrfCookie();
  if (fromCookie) return fromCookie;
  if (csrfToken) return csrfToken;
  if (!API_URL) return null;
  try {
    const response = await fetch(`${API_URL}/auth/csrf`, { credentials: 'include' });
    if (!response.ok) return null;
    const payload = (await response.json()) as { csrfToken?: string };
    csrfToken = payload.csrfToken ?? null;
    return csrfToken;
  } catch {
    // CSRF token olinmasa — so'rov serversiz baribir bajarilmaydi; xato
    // keyingi qadamda tarmoq xatosi sifatida chiqadi.
    return null;
  }
}

async function toHttpError(response: Response): Promise<AuthError> {
  let payload: { code?: string; retryAfterSec?: number } | null = null;
  try {
    payload = (await response.json()) as { code?: string; retryAfterSec?: number };
  } catch {
    payload = null;
  }

  let code: AuthError['code'] = 'UNKNOWN';
  if (isAuthErrorCode(payload?.code)) {
    code = payload.code;
  } else if (response.status === 429) {
    code = 'TOO_MANY_REQUESTS';
  } else if (response.status === 423) {
    code = 'ACCOUNT_LOCKED';
  } else if (response.status >= 500) {
    code = 'SERVER';
  }

  const retryHeader = Number(response.headers.get('Retry-After'));
  const retryAfterSec =
    payload?.retryAfterSec ??
    (Number.isFinite(retryHeader) && retryHeader > 0 ? retryHeader : undefined);

  return new AuthError(code, { status: response.status, retryAfterSec });
}

type RequestOptions = {
  method?: 'GET' | 'POST';
  body?: unknown;
  /** `auth: true` — access token qo'shiladi. */
  auth?: boolean;
};

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'POST', body, auth = false } = options;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  if (method !== 'GET') {
    const csrf = await ensureCsrfToken();
    if (csrf) headers['X-CSRF-Token'] = csrf;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (cause) {
    throw new AuthError('NETWORK', { cause });
  } finally {
    clearTimeout(timer);
  }

  if (!response.ok) throw await toHttpError(response);
  if (response.status === 204) return undefined as T;
  try {
    return (await response.json()) as T;
  } catch (cause) {
    throw new AuthError('SERVER', { cause });
  }
}

/**
 * Access tokenni yangilaydi. Bir vaqtda bir nechta 401 kelsa ham faqat
 * bitta `/auth/refresh` so'rovi ketadi — eski refresh token ikki marta
 * ishlatilib, rotation tomonidan bekor qilinmasligi uchun.
 */
export function refreshAccessToken(): Promise<AuthSession | null> {
  if (!HAS_LIVE_API) return Promise.resolve(null);
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const session = await apiRequest<AuthSession>('/auth/refresh', {
          method: 'POST',
          auth: true,
        });
        setAccessToken(session.accessToken);
        return session;
      } catch {
        setAccessToken(null);
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}
