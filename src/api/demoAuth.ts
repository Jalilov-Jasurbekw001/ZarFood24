import { AuthError } from '../auth/errors';
import { LOCKOUT_DURATION_MS, LockoutTracker } from '../auth/lockout';
import type { AuthSession, AuthUser, LoginInput, ResetPasswordInput, VerifyOtpInput } from '../auth/types';
import { normalizeIdentifier } from '../auth/validation';

/**
 * DEMO auth backend — server hali ulanmagan paytda login oqimini to'liq
 * sinash uchun. Bu xavfsizlik chegarasi EMAS:
 *
 *  - haqiqiy serverda parol bcrypt/argon2 bilan hash qilinadi;
 *  - JWT access/refresh tokenlarini server imzolaydi, refresh token
 *    httpOnly + Secure + SameSite=Strict cookie'da yuboriladi;
 *  - 5 xato -> 15 daqiqa blok, CSRF tekshiruvi serverda bajariladi.
 *
 * Bu yerda hech qanday parol saqlanmaydi (na ochiq, na hash). Demo har
 * qanday to'g'ri formatdagi parolni qabul qiladi. Xato va bloklashni
 * ko'rsatish uchun bitta "bloklangan" demo raqam mavjud.
 */

export const DEMO_OTP_CODE = '123456';
export const DEMO_OTP_TTL_MS = 2 * 60 * 1000;
export const DEMO_RESEND_COOLDOWN_MS = 60 * 1000;
export const DEMO_ACCESS_TTL_SEC = 15 * 60;
/** Bu raqamga har doim "noto'g'ri ma'lumot" javobi qaytadi (bloklash demosi). */
export const DEMO_BLOCKED_IDENTIFIER = '+998900000000';

type Challenge = {
  code: string;
  expiresAt: number;
  resendAt: number;
};

type RefreshEntry = {
  identifier: string;
  used: boolean;
};

export type IssuedSession = {
  session: AuthSession;
  refreshToken: string;
};

function userFromIdentifier(identifier: string): AuthUser {
  if (identifier.includes('@')) {
    const local = identifier.split('@')[0] ?? '';
    const name = local.length > 0 ? local.charAt(0).toUpperCase() + local.slice(1) : '';
    return { id: `demo:${identifier}`, name, email: identifier };
  }
  return { id: `demo:${identifier}`, name: '', phone: identifier };
}

export class DemoAuthBackend {
  private lockout = new LockoutTracker();
  private otpChallenges = new Map<string, Challenge>();
  private resetChallenges = new Map<string, Challenge>();
  private refreshTokens = new Map<string, RefreshEntry>();
  private sequence = 0;

  resetAll(): void {
    this.lockout.reset();
    this.otpChallenges.clear();
    this.resetChallenges.clear();
    this.refreshTokens.clear();
  }

  private issue(identifier: string): IssuedSession {
    this.sequence += 1;
    const refreshToken = `demo-refresh-${this.sequence}-${Date.now()}`;
    this.refreshTokens.set(refreshToken, { identifier, used: false });
    return {
      session: {
        user: userFromIdentifier(identifier),
        accessToken: `demo-access-${this.sequence}-${Date.now()}`,
        expiresIn: DEMO_ACCESS_TTL_SEC,
      },
      refreshToken,
    };
  }

  login(input: LoginInput, now: number = Date.now()): IssuedSession {
    const identifier = normalizeIdentifier(input.identifier);
    const status = this.lockout.status(identifier, now);
    if (status.locked) {
      throw new AuthError('ACCOUNT_LOCKED', { retryAfterSec: status.retryAfterSec });
    }
    // Demo: parol tekshirilmaydi va saqlanmaydi. Faqat xato yo'lini ko'rsatamiz.
    if (identifier === DEMO_BLOCKED_IDENTIFIER) {
      const after = this.lockout.recordFailure(identifier, now);
      if (after.locked) {
        throw new AuthError('ACCOUNT_LOCKED', { retryAfterSec: after.retryAfterSec });
      }
      throw new AuthError('INVALID_CREDENTIALS');
    }
    this.lockout.clear(identifier);
    return this.issue(identifier);
  }

  requestOtp(
    identifierRaw: string,
    now: number = Date.now(),
  ): { expiresInSec: number; retryAfterSec: number; devCode: string } {
    const identifier = normalizeIdentifier(identifierRaw);
    const existing = this.otpChallenges.get(identifier);
    if (existing && existing.resendAt > now) {
      throw new AuthError('TOO_MANY_REQUESTS', {
        retryAfterSec: Math.ceil((existing.resendAt - now) / 1000),
      });
    }
    this.otpChallenges.set(identifier, {
      code: DEMO_OTP_CODE,
      expiresAt: now + DEMO_OTP_TTL_MS,
      resendAt: now + DEMO_RESEND_COOLDOWN_MS,
    });
    return {
      expiresInSec: Math.floor(DEMO_OTP_TTL_MS / 1000),
      retryAfterSec: Math.floor(DEMO_RESEND_COOLDOWN_MS / 1000),
      devCode: DEMO_OTP_CODE,
    };
  }

  verifyOtp(input: VerifyOtpInput, now: number = Date.now()): IssuedSession {
    const identifier = normalizeIdentifier(input.identifier);
    const lockKey = `otp:${identifier}`;
    const status = this.lockout.status(lockKey, now);
    if (status.locked) {
      throw new AuthError('ACCOUNT_LOCKED', { retryAfterSec: status.retryAfterSec });
    }

    const challenge = this.otpChallenges.get(identifier);
    if (!challenge) throw new AuthError('OTP_EXPIRED');
    if (challenge.expiresAt <= now) {
      this.otpChallenges.delete(identifier);
      throw new AuthError('OTP_EXPIRED');
    }
    if (challenge.code !== input.code) {
      const after = this.lockout.recordFailure(lockKey, now);
      if (after.locked) {
        throw new AuthError('ACCOUNT_LOCKED', { retryAfterSec: after.retryAfterSec });
      }
      throw new AuthError('OTP_INVALID');
    }

    this.otpChallenges.delete(identifier);
    this.lockout.clear(lockKey);
    this.lockout.clear(identifier);
    return this.issue(identifier);
  }

  requestPasswordReset(
    identifierRaw: string,
    now: number = Date.now(),
  ): { expiresInSec: number; retryAfterSec: number; devCode: string } {
    const identifier = normalizeIdentifier(identifierRaw);
    const existing = this.resetChallenges.get(identifier);
    if (existing && existing.resendAt > now) {
      throw new AuthError('TOO_MANY_REQUESTS', {
        retryAfterSec: Math.ceil((existing.resendAt - now) / 1000),
      });
    }
    this.resetChallenges.set(identifier, {
      code: DEMO_OTP_CODE,
      expiresAt: now + DEMO_OTP_TTL_MS,
      resendAt: now + DEMO_RESEND_COOLDOWN_MS,
    });
    return {
      expiresInSec: Math.floor(DEMO_OTP_TTL_MS / 1000),
      retryAfterSec: Math.floor(DEMO_RESEND_COOLDOWN_MS / 1000),
      devCode: DEMO_OTP_CODE,
    };
  }

  resetPassword(input: ResetPasswordInput, now: number = Date.now()): void {
    const identifier = normalizeIdentifier(input.identifier);
    const challenge = this.resetChallenges.get(identifier);
    if (!challenge || challenge.expiresAt <= now) {
      throw new AuthError('INVALID_RESET_CODE');
    }
    if (challenge.code !== input.code) {
      throw new AuthError('INVALID_RESET_CODE');
    }
    this.resetChallenges.delete(identifier);
    this.lockout.clear(identifier);
    // Parol o'zgargach eski sessiyalar yopiladi (refresh tokenlar bekor).
    for (const [token, entry] of this.refreshTokens) {
      if (entry.identifier === identifier) this.refreshTokens.delete(token);
    }
  }

  /**
   * Refresh token rotation: eski token darhol bekor qilinadi va yangisi
   * beriladi. Ishlatilgan token qayta kelsa — o'g'irlik belgisi, shu
   * foydalanuvchining barcha sessiyalari bekor qilinadi.
   */
  refresh(refreshToken: string | null): IssuedSession {
    if (!refreshToken) throw new AuthError('SESSION_EXPIRED');
    const entry = this.refreshTokens.get(refreshToken);
    if (!entry) throw new AuthError('SESSION_EXPIRED');
    if (entry.used) {
      for (const [token, item] of this.refreshTokens) {
        if (item.identifier === entry.identifier) this.refreshTokens.delete(token);
      }
      throw new AuthError('SESSION_EXPIRED');
    }
    entry.used = true;
    return this.issue(entry.identifier);
  }

  /** "Meni eslab qol" uchun: yangi sessiya ochadi (cookie amal qilgandek). */
  restore(user: AuthUser): IssuedSession {
    const identifier = user.phone ?? user.email;
    if (!identifier) throw new AuthError('SESSION_EXPIRED');
    return this.issue(identifier);
  }

  logout(refreshToken: string | null): void {
    if (refreshToken) this.refreshTokens.delete(refreshToken);
  }

  /** Testlar uchun: joriy blok holati. */
  lockoutStatus(identifierRaw: string, now: number = Date.now()) {
    return this.lockout.status(normalizeIdentifier(identifierRaw), now);
  }

  /** Testlar uchun: blok muddati konstantasi. */
  static readonly lockoutMs = LOCKOUT_DURATION_MS;
}
