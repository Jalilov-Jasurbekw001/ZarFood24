import assert from 'node:assert/strict';
import { test } from 'node:test';

import { AuthError } from '../auth/errors';
import {
  DEMO_BLOCKED_IDENTIFIER,
  DEMO_OTP_CODE,
  DEMO_OTP_TTL_MS,
  DEMO_RESEND_COOLDOWN_MS,
  DemoAuthBackend,
} from './demoAuth';

function expectAuthError(fn: () => unknown, code: string): AuthError {
  let caught: unknown;
  try {
    fn();
  } catch (error) {
    caught = error;
  }
  if (!(caught instanceof AuthError)) {
    throw new Error(`AuthError(${code}) kutilgan edi`);
  }
  assert.equal(caught.code, code);
  return caught;
}

test('login: to‘g‘ri formatdagi ma’lumot bilan sessiya beradi', () => {
  const backend = new DemoAuthBackend();
  const issued = backend.login(
    { identifier: '+998 90 123 45 67', password: 'secret123', remember: false },
    1000,
  );
  assert.equal(issued.session.user.phone, '+998901234567');
  assert.equal(issued.session.expiresIn, 15 * 60);
  assert.ok(issued.session.accessToken.length > 0);
  assert.ok(issued.refreshToken.length > 0);
  assert.equal(issued.refreshToken.includes('secret123'), false);
});

test('login: email bilan kirganda user.email o‘rnatiladi', () => {
  const backend = new DemoAuthBackend();
  const issued = backend.login(
    { identifier: 'Ali@Mail.UZ', password: 'secret123', remember: true },
    1000,
  );
  assert.equal(issued.session.user.email, 'ali@mail.uz');
  assert.equal(issued.session.user.name, 'Ali');
});

test('login: 5 marta xatodan keyin 15 daqiqaga bloklanadi', () => {
  const backend = new DemoAuthBackend();
  const now = 1_000_000;
  const input = { identifier: DEMO_BLOCKED_IDENTIFIER, password: 'secret123', remember: false };

  for (let i = 0; i < 4; i += 1) {
    expectAuthError(() => backend.login(input, now), 'INVALID_CREDENTIALS');
  }
  const locked = expectAuthError(() => backend.login(input, now), 'ACCOUNT_LOCKED');
  assert.equal(locked.retryAfterSec, 900);

  const blocked = expectAuthError(() => backend.login(input, now + 60_000), 'ACCOUNT_LOCKED');
  assert.equal(blocked.retryAfterSec, 840);

  assert.equal(backend.lockoutStatus(input.identifier, now + 15 * 60 * 1000).locked, false);
});

test('OTP: kod yuboriladi, muddati va qayta yuborish cheklovi ishlaydi', () => {
  const backend = new DemoAuthBackend();
  const now = 2_000_000;
  const identifier = 'otp@mail.uz';

  const sent = backend.requestOtp(identifier, now);
  assert.equal(sent.devCode, DEMO_OTP_CODE);
  assert.equal(sent.expiresInSec, DEMO_OTP_TTL_MS / 1000);
  assert.equal(sent.retryAfterSec, DEMO_RESEND_COOLDOWN_MS / 1000);

  maybeCooldown(backend, identifier, now);
  expectAuthError(
    () => backend.verifyOtp({ identifier, code: '000000', remember: false }, now + 1000),
    'OTP_INVALID',
  );
  expectAuthError(
    () =>
      backend.verifyOtp(
        { identifier, code: DEMO_OTP_CODE, remember: false },
        now + DEMO_OTP_TTL_MS + 1,
      ),
    'OTP_EXPIRED',
  );
});

test('OTP: to‘g‘ri kod sessiya ochadi, 5 xato kod bloklaydi', () => {
  const backend = new DemoAuthBackend();
  const now = 3_000_000;

  const okBackend = new DemoAuthBackend();
  okBackend.requestOtp('a@mail.uz', now);
  const issued = okBackend.verifyOtp({ identifier: 'a@mail.uz', code: DEMO_OTP_CODE, remember: false }, now + 1000);
  assert.equal(issued.session.user.email, 'a@mail.uz');

  backend.requestOtp('b@mail.uz', now);
  for (let i = 0; i < 4; i += 1) {
    expectAuthError(
      () => backend.verifyOtp({ identifier: 'b@mail.uz', code: '111111', remember: false }, now + 1000),
      'OTP_INVALID',
    );
  }
  const locked = expectAuthError(
    () => backend.verifyOtp({ identifier: 'b@mail.uz', code: '111111', remember: false }, now + 1000),
    'ACCOUNT_LOCKED',
  );
  assert.equal(locked.retryAfterSec, 900);
});

function maybeCooldown(backend: DemoAuthBackend, identifier: string, now: number) {
  const error = expectAuthError(() => backend.requestOtp(identifier, now + 1000), 'TOO_MANY_REQUESTS');
  assert.equal(error.retryAfterSec, 59);
}

test('refresh: token har safar yangilanadi, eski token qayta ishlatilsa sessiya yopiladi', () => {
  const backend = new DemoAuthBackend();
  const issued = backend.login({ identifier: 'a@mail.uz', password: 'secret123', remember: false }, 1000);

  const rotated = backend.refresh(issued.refreshToken);
  assert.notEqual(rotated.refreshToken, issued.refreshToken);
  assert.ok(rotated.session.accessToken.length > 0);

  // Eski tokenni qayta yuborish — o'g'irlik belgisi: yangi token ham bekor.
  expectAuthError(() => backend.refresh(issued.refreshToken), 'SESSION_EXPIRED');
  expectAuthError(() => backend.refresh(rotated.refreshToken), 'SESSION_EXPIRED');

  expectAuthError(() => backend.refresh(null), 'SESSION_EXPIRED');
  expectAuthError(() => backend.refresh('notanish'), 'SESSION_EXPIRED');
});

test('parolni tiklash: kod tekshiriladi, muvaffaqiyatdan keyin eski sessiyalar yopiladi', () => {
  const backend = new DemoAuthBackend();
  const now = 4_000_000;
  const identifier = 'reset@mail.uz';

  const login = backend.login({ identifier, password: 'secret123', remember: false }, now);
  const sent = backend.requestPasswordReset(identifier, now);
  assert.equal(sent.devCode, DEMO_OTP_CODE);

  expectAuthError(
    () => backend.resetPassword({ identifier, code: '999999', password: 'newpass123' }, now + 1000),
    'INVALID_RESET_CODE',
  );

  backend.resetPassword({ identifier, code: DEMO_OTP_CODE, password: 'newpass123' }, now + 1000);
  // Eski refresh token endi ishlamaydi.
  expectAuthError(() => backend.refresh(login.refreshToken), 'SESSION_EXPIRED');
  // Kod bir martalik.
  expectAuthError(
    () => backend.resetPassword({ identifier, code: DEMO_OTP_CODE, password: 'newpass456' }, now + 2000),
    'INVALID_RESET_CODE',
  );
});

test('logout refresh tokenni bekor qiladi', () => {
  const backend = new DemoAuthBackend();
  const issued = backend.login({ identifier: 'out@mail.uz', password: 'secret123', remember: false }, 1000);
  backend.logout(issued.refreshToken);
  expectAuthError(() => backend.refresh(issued.refreshToken), 'SESSION_EXPIRED');
});
