import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  AuthError,
  describeAuthError,
  formatRetryAfter,
  isAuthErrorCode,
  toAuthError,
} from './errors';

test('invalid credentials: umumiy tushunarli xabar', () => {
  const info = describeAuthError(new AuthError('INVALID_CREDENTIALS'));
  assert.equal(info.key, 'auth.errors.invalidCredentials');
  assert.equal(info.params, undefined);
});

test('bloklash: qolgan vaqt mm:ss ko‘rinishida qaytadi', () => {
  const info = describeAuthError(new AuthError('ACCOUNT_LOCKED', { retryAfterSec: 899 }));
  assert.equal(info.key, 'auth.errors.locked');
  assert.deepEqual(info.params, { time: '14:59' });
});

test('OTP, tarmoq va server xatolari to‘g‘ri kalitlarga moslanadi', () => {
  assert.equal(describeAuthError(new AuthError('OTP_INVALID')).key, 'auth.errors.otpCode');
  assert.equal(describeAuthError(new AuthError('OTP_EXPIRED')).key, 'auth.errors.otpCode');
  assert.equal(describeAuthError(new AuthError('INVALID_RESET_CODE')).key, 'auth.errors.otpCode');
  assert.equal(describeAuthError(new AuthError('NETWORK')).key, 'auth.errors.network');
  assert.equal(describeAuthError(new AuthError('SERVER')).key, 'auth.errors.server');
  assert.equal(describeAuthError(new AuthError('WEAK_PASSWORD')).key, 'auth.errors.weakPassword');
  assert.equal(describeAuthError(new AuthError('SESSION_EXPIRED')).key, 'auth.errors.unknown');
});

test('TOO_MANY_REQUESTS: vaqt bo‘lsa sanab ko‘rsatiladi', () => {
  const withTime = describeAuthError(new AuthError('TOO_MANY_REQUESTS', { retryAfterSec: 30 }));
  assert.equal(withTime.key, 'auth.errors.rateLimitedIn');
  assert.deepEqual(withTime.params, { time: '00:30' });

  const withoutTime = describeAuthError(new AuthError('TOO_MANY_REQUESTS'));
  assert.equal(withoutTime.key, 'auth.errors.rateLimited');
});

test('notanish xato AuthError(UNKNOWN) ga aylantiriladi', () => {
  const err = toAuthError(new Error('boom'));
  assert.equal(err.code, 'UNKNOWN');
  assert.equal(describeAuthError('string xato').key, 'auth.errors.unknown');
  assert.equal(isAuthErrorCode('NETWORK'), true);
  assert.equal(isAuthErrorCode('NOPE'), false);
  assert.equal(isAuthErrorCode(undefined), false);
});

test('formatRetryAfter: soniyalarni 00:00 ko‘rinishida beradi', () => {
  assert.equal(formatRetryAfter(0), '00:00');
  assert.equal(formatRetryAfter(5), '00:05');
  assert.equal(formatRetryAfter(59.2), '01:00');
  assert.equal(formatRetryAfter(900), '15:00');
  assert.equal(formatRetryAfter(-10), '00:00');
});
