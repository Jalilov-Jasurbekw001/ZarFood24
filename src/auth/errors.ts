/**
 * Markazlashtirilgan auth xatolari.
 *
 * Transport (fetch, demo, tarmoq) xatolari shu yerdagi `AuthError` ga
 * keltiriladi. Ekranlar matnni o'zi yozmaydi — `describeAuthError` i18n
 * kaliti va parametrlarini qaytaradi.
 */

export type AuthErrorCode =
  | 'INVALID_CREDENTIALS'
  | 'ACCOUNT_LOCKED'
  | 'OTP_INVALID'
  | 'OTP_EXPIRED'
  | 'INVALID_RESET_CODE'
  | 'TOO_MANY_REQUESTS'
  | 'WEAK_PASSWORD'
  | 'SESSION_EXPIRED'
  | 'NETWORK'
  | 'SERVER'
  | 'UNKNOWN';

const ERROR_CODES: readonly AuthErrorCode[] = [
  'INVALID_CREDENTIALS',
  'ACCOUNT_LOCKED',
  'OTP_INVALID',
  'OTP_EXPIRED',
  'INVALID_RESET_CODE',
  'TOO_MANY_REQUESTS',
  'WEAK_PASSWORD',
  'SESSION_EXPIRED',
  'NETWORK',
  'SERVER',
  'UNKNOWN',
];

export function isAuthErrorCode(value: unknown): value is AuthErrorCode {
  return typeof value === 'string' && (ERROR_CODES as readonly string[]).includes(value);
}

export type AuthErrorOptions = {
  retryAfterSec?: number;
  status?: number;
  cause?: unknown;
};

export class AuthError extends Error {
  readonly code: AuthErrorCode;
  readonly retryAfterSec?: number;
  readonly status?: number;

  constructor(code: AuthErrorCode, options: AuthErrorOptions = {}) {
    super(code);
    this.name = 'AuthError';
    this.code = code;
    this.retryAfterSec = options.retryAfterSec;
    this.status = options.status;
    if (options.cause !== undefined) {
      this.cause = options.cause;
    }
  }
}

export function toAuthError(error: unknown): AuthError {
  if (error instanceof AuthError) return error;
  return new AuthError('UNKNOWN', { cause: error });
}

/** 899 -> "14:59". */
export function formatRetryAfter(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export type AuthErrorDescription = {
  key: string;
  params?: Record<string, string | number>;
};

export function describeAuthError(error: unknown): AuthErrorDescription {
  const err = toAuthError(error);
  switch (err.code) {
    case 'INVALID_CREDENTIALS':
      return { key: 'auth.errors.invalidCredentials' };
    case 'ACCOUNT_LOCKED':
      return {
        key: 'auth.errors.locked',
        params: { time: formatRetryAfter(err.retryAfterSec ?? 900) },
      };
    case 'OTP_INVALID':
    case 'OTP_EXPIRED':
    case 'INVALID_RESET_CODE':
      return { key: 'auth.errors.otpCode' };
    case 'TOO_MANY_REQUESTS':
      return err.retryAfterSec
        ? { key: 'auth.errors.rateLimitedIn', params: { time: formatRetryAfter(err.retryAfterSec) } }
        : { key: 'auth.errors.rateLimited' };
    case 'WEAK_PASSWORD':
      return { key: 'auth.errors.weakPassword' };
    case 'NETWORK':
      return { key: 'auth.errors.network' };
    case 'SERVER':
      return { key: 'auth.errors.server' };
    case 'SESSION_EXPIRED':
    case 'UNKNOWN':
    default:
      return { key: 'auth.errors.unknown' };
  }
}
