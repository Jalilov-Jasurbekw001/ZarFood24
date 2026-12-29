import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatPhoneInput, normalizePhone, phoneDigitCount } from './phone';

test('mahalliy 998 bilan boshlanadigan raqam to‘g‘ri formatlanadi', () => {
  assert.equal(formatPhoneInput('998123456'), '+998 99 812 34 56');
  assert.equal(phoneDigitCount('998123456'), 9);
  assert.equal(normalizePhone('998123456'), '+998998123456');
});

test('xalqaro prefiks va odatiy formatlar saqlanadi', () => {
  assert.equal(formatPhoneInput('+998 90 123 45 67'), '+998 90 123 45 67');
  assert.equal(formatPhoneInput('998901234567'), '+998 90 123 45 67');
  assert.equal(phoneDigitCount('+998 '), 0);
  assert.equal(normalizePhone('+998 (90) 123-45-67'), '+998901234567');
});

test('harflar, noto‘g‘ri + prefiksi va ortiqcha raqam rad qilinadi', () => {
  for (const value of ['abc901234567', '+901234567', '9012+34567', '+9989012345678']) {
    assert.equal(normalizePhone(value), null);
  }
});
