/**
 * Kirish urinishlarini cheklash (rate limiting).
 *
 * Server tomonda bu majburiy: 5 marta xato -> 15 daqiqa blok. Bu yerdagi
 * klass serverdagi mantiqning aynan nusxasi — demo rejim va unit testlar
 * uchun. Vaqt `now` parametri orqali beriladi, shuning uchun testlar
 * haqiqiy taymerga bog'lanmaydi.
 */

export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

export type LockoutStatus = {
  locked: boolean;
  /** Blok tugashiga qolgan soniya. */
  retryAfterSec: number;
  /** Blokgacha qolgan urinishlar soni. */
  attemptsLeft: number;
};

type Entry = {
  failures: number;
  /** 0 — hali bloklanmagan. */
  lockedUntil: number;
};

export class LockoutTracker {
  private entries = new Map<string, Entry>();

  status(key: string, now: number = Date.now()): LockoutStatus {
    const entry = this.entries.get(key);
    if (!entry) {
      return { locked: false, retryAfterSec: 0, attemptsLeft: MAX_LOGIN_ATTEMPTS };
    }
    if (entry.lockedUntil > now) {
      return {
        locked: true,
        retryAfterSec: Math.ceil((entry.lockedUntil - now) / 1000),
        attemptsLeft: 0,
      };
    }
    if (entry.lockedUntil !== 0) {
      // Blok muddati tugadi — hisoblagich noldan boshlanadi.
      this.entries.delete(key);
      return { locked: false, retryAfterSec: 0, attemptsLeft: MAX_LOGIN_ATTEMPTS };
    }
    return {
      locked: false,
      retryAfterSec: 0,
      attemptsLeft: Math.max(0, MAX_LOGIN_ATTEMPTS - entry.failures),
    };
  }

  recordFailure(key: string, now: number = Date.now()): LockoutStatus {
    const current = this.status(key, now);
    if (current.locked) return current;

    const failures = (this.entries.get(key)?.failures ?? 0) + 1;
    if (failures >= MAX_LOGIN_ATTEMPTS) {
      const lockedUntil = now + LOCKOUT_DURATION_MS;
      this.entries.set(key, { failures, lockedUntil });
      return {
        locked: true,
        retryAfterSec: Math.ceil(LOCKOUT_DURATION_MS / 1000),
        attemptsLeft: 0,
      };
    }
    this.entries.set(key, { failures, lockedUntil: 0 });
    return {
      locked: false,
      retryAfterSec: 0,
      attemptsLeft: MAX_LOGIN_ATTEMPTS - failures,
    };
  }

  clear(key: string): void {
    this.entries.delete(key);
  }

  reset(): void {
    this.entries.clear();
  }
}
