import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  LOCKOUT_DURATION_MS,
  MAX_LOGIN_ATTEMPTS,
  LockoutTracker,
} from './lockout';

test('5 marta xatodan keyin 15 daqiqaga bloklanadi', () => {
  const tracker = new LockoutTracker();
  const key = '+998901234567';
  const now = 1_000_000;

  for (let i = 1; i < MAX_LOGIN_ATTEMPTS; i += 1) {
    const status = tracker.recordFailure(key, now);
    assert.equal(status.locked, false);
    assert.equal(status.attemptsLeft, MAX_LOGIN_ATTEMPTS - i);
  }

  const locked = tracker.recordFailure(key, now);
  assert.equal(locked.locked, true);
  assert.equal(locked.attemptsLeft, 0);
  assert.equal(locked.retryAfterSec, LOCKOUT_DURATION_MS / 1000);

  // Blok paytida keyingi urinishlar rad etiladi va vaqt kamayadi.
  const stillLocked = tracker.status(key, now + 5 * 60 * 1000);
  assert.equal(stillLocked.locked, true);
  assert.equal(stillLocked.retryAfterSec, 10 * 60);

  const failedWhileLocked = tracker.recordFailure(key, now + 60_000);
  assert.equal(failedWhileLocked.locked, true);
  assert.equal(failedWhileLocked.retryAfterSec, 14 * 60);
});

test('blok muddati tugagach hisoblagich noldan boshlanadi', () => {
  const tracker = new LockoutTracker();
  const key = 'user@mail.uz';
  const now = 5_000_000;

  for (let i = 0; i < MAX_LOGIN_ATTEMPTS; i += 1) tracker.recordFailure(key, now);
  assert.equal(tracker.status(key, now + LOCKOUT_DURATION_MS - 1).locked, true);

  const expired = tracker.status(key, now + LOCKOUT_DURATION_MS);
  assert.equal(expired.locked, false);
  assert.equal(expired.attemptsLeft, MAX_LOGIN_ATTEMPTS);
});

test('muvaffaqiyatli kirish xatolarni tozalaydi va kalitlar alohida', () => {
  const tracker = new LockoutTracker();
  const now = 2_000_000;

  tracker.recordFailure('a', now);
  tracker.recordFailure('b', now);
  tracker.recordFailure('b', now);
  assert.equal(tracker.status('a', now).attemptsLeft, 4);
  assert.equal(tracker.status('b', now).attemptsLeft, 3);

  tracker.clear('b');
  assert.equal(tracker.status('b', now).attemptsLeft, MAX_LOGIN_ATTEMPTS);
  assert.equal(tracker.status('a', now).attemptsLeft, 4);

  tracker.reset();
  assert.equal(tracker.status('a', now).attemptsLeft, MAX_LOGIN_ATTEMPTS);
});
