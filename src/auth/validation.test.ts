import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  identifierKindOf,
  identifierSchema,
  loginSchema,
  maskIdentifier,
  normalizeIdentifier,
  otpFormSchema,
  otpSchema,
  parseForm,
  passwordSchema,
  passwordStrength,
  resetPasswordFormSchema,
} from './validation';

test('identifier: telefon formati qabul qilinadi va +998XXXXXXXXX ga keltiriladi', () => {
  assert.equal(normalizeIdentifier('+998 90 123 45 67'), '+998901234567');
  assert.equal(normalizeIdentifier('901234567'), '+998901234567');
  assert.equal(identifierSchema.safeParse('+998 90 123 45 67').success, true);
  assert.equal(identifierKindOf('+998 90 123 45 67'), 'phone');
});

test('identifier: email qabul qilinadi, kichik harflarga keltiriladi', () => {
  assert.equal(normalizeIdentifier('  User@Mail.UZ '), 'user@mail.uz');
  assert.equal(identifierSchema.safeParse('user@mail.uz').success, true);
  assert.equal(identifierKindOf('user@mail.uz'), 'email');
});

test('identifier: bo‘sh, qisqa telefon va noto‘g‘ri email xato kalitini qaytaradi', () => {
  const empty = parseForm(identifierSchema, '');
  assert.equal(empty.ok, false);
  if (!empty.ok) assert.deepEqual(empty.errors, {});

  const emptyForm = parseForm(loginSchema, {
    identifier: '   ',
    password: 'secret123',
    remember: false,
  });
  assert.equal(emptyForm.ok, false);
  if (!emptyForm.ok) assert.equal(emptyForm.errors.identifier, 'auth.errors.identifierRequired');

  const shortPhone = parseForm(loginSchema, {
    identifier: '+998 90 123',
    password: 'secret123',
    remember: false,
  });
  assert.equal(shortPhone.ok, false);
  if (!shortPhone.ok) assert.equal(shortPhone.errors.identifier, 'auth.errors.invalidPhone');

  const badEmail = parseForm(loginSchema, {
    identifier: 'user@mail',
    password: 'secret123',
    remember: false,
  });
  assert.equal(badEmail.ok, false);
  if (!badEmail.ok) assert.equal(badEmail.errors.identifier, 'auth.errors.invalidEmail');
});

test('password: uzunlik va harf+raqam talabi', () => {
  assert.equal(passwordSchema.safeParse('').error?.issues[0]?.message, 'auth.errors.passwordRequired');
  assert.equal(passwordSchema.safeParse('abc12').error?.issues[0]?.message, 'auth.errors.passwordShort');
  assert.equal(
    passwordSchema.safeParse('abcdefgh').error?.issues[0]?.message,
    'auth.errors.passwordWeak',
  );
  assert.equal(
    passwordSchema.safeParse('12345678').error?.issues[0]?.message,
    'auth.errors.passwordWeak',
  );
  assert.equal(passwordSchema.safeParse('secret123').success, true);
  assert.equal(
    passwordSchema.safeParse('a1'.repeat(70)).error?.issues[0]?.message,
    'auth.errors.passwordLong',
  );
});

test('loginSchema: to‘g‘ri forma o‘tadi, noto‘g‘ri maydonlar xatosi qaytadi', () => {
  const ok = parseForm(loginSchema, {
    identifier: '+998901234567',
    password: 'secret123',
    remember: true,
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.data.identifier, '+998901234567');
    assert.equal(ok.data.remember, true);
  }

  const bad = parseForm(loginSchema, { identifier: 'abc', password: '1', remember: false });
  assert.equal(bad.ok, false);
  if (!bad.ok) {
    assert.equal(bad.errors.identifier, 'auth.errors.invalidPhone');
    assert.equal(bad.errors.password, 'auth.errors.passwordShort');
  }
});

test('OTP: faqat 6 raqam', () => {
  assert.equal(otpSchema.safeParse('123456').success, true);
  assert.equal(otpSchema.safeParse(' 123456 ').success, true);
  assert.equal(otpSchema.safeParse('12345').error?.issues[0]?.message, 'auth.errors.otpInvalid');
  assert.equal(otpSchema.safeParse('12a456').error?.issues[0]?.message, 'auth.errors.otpInvalid');

  const form = parseForm(otpFormSchema, { code: '123', remember: false });
  assert.equal(form.ok, false);
  if (!form.ok) assert.equal(form.errors.code, 'auth.errors.otpInvalid');
});

test('resetPasswordFormSchema: parollar mos kelmasa confirm maydonida xato', () => {
  const mismatch = parseForm(resetPasswordFormSchema, {
    code: '123456',
    password: 'secret123',
    confirm: 'secret124',
  });
  assert.equal(mismatch.ok, false);
  if (!mismatch.ok) assert.equal(mismatch.errors.confirm, 'auth.errors.passwordMismatch');

  const ok = parseForm(resetPasswordFormSchema, {
    code: '123456',
    password: 'secret123',
    confirm: 'secret123',
  });
  assert.equal(ok.ok, true);
});

test('passwordStrength: 1 zaif, 2 o‘rtacha, 3 kuchli', () => {
  assert.equal(passwordStrength(''), 0);
  assert.equal(passwordStrength('12345678'), 1);
  assert.equal(passwordStrength('abcd1234'), 2);
  assert.equal(passwordStrength('abcd1234!'), 3);
  assert.equal(passwordStrength('verylongpassword12'), 3);
});

test('maskIdentifier: telefon va emailni yashiradi', () => {
  assert.equal(maskIdentifier('+998901234567'), '+998 90 *** 45 67');
  assert.equal(maskIdentifier('user@mail.uz'), 'us**@mail.uz');
});
