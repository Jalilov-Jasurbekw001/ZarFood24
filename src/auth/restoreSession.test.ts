import assert from 'node:assert/strict';
import { test } from 'node:test';
import { restoreVerifiedUser } from './restoreSession';

const cached = { id: 'cached', name: 'Cached' };
const verified = { id: 'verified', name: 'Verified' };

test('restore: refresh tasdiqlagan profilni qaytaradi', async () => {
  assert.deepEqual(await restoreVerifiedUser({
    refresh: async () => ({ user: verified, accessToken: 'test', expiresIn: 900 }),
  }, cached), verified);
});

test('restore: sessiya bekor qilinganda cached profilni rad etadi', async () => {
  assert.equal(await restoreVerifiedUser({ refresh: async () => null }, cached), null);
});

test('restore: tarmoq xatosida sessiya tasdiqlanmagan hisoblanadi', async () => {
  assert.equal(await restoreVerifiedUser({
    refresh: async () => { throw new Error('offline'); },
  }, cached), null);
});
