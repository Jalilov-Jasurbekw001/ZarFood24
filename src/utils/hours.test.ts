import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getOpenState, type Schedule } from './hours';

const schedule: Schedule = {
  0: null, 1: { open: '09:00', close: '22:00' },
  2: null, 3: null, 4: null, 5: null, 6: null,
};

test('Toshkent: UTC 04:00 da dushanba soat 09:00 ochiladi', () => {
  assert.equal(getOpenState(schedule, new Date('2026-12-28T03:59:00Z')).open, false);
  assert.equal(getOpenState(schedule, new Date('2026-12-28T04:00:00Z')).open, true);
  assert.equal(getOpenState(schedule, new Date('2026-12-28T17:00:00Z')).open, false);
});

test('Toshkent: UTC yakshanba bo‘lsa ham mahalliy dushanba aniqlanadi', () => {
  const state = getOpenState(schedule, new Date('2026-12-27T20:00:00Z'));
  assert.equal(state.weekday, 1);
  assert.equal(state.nextOpen?.dayOffset, 0);
  assert.equal(state.nextOpen?.at, 540);
});

test('Toshkent: yarim tundan o‘tadigan smena', () => {
  const overnight = { ...schedule, 1: { open: '10:00', close: '02:00' } };
  assert.equal(getOpenState(overnight, new Date('2026-12-28T20:59:00Z')).open, true);
  assert.equal(getOpenState(overnight, new Date('2026-12-28T21:00:00Z')).open, false);
});
