import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword } from './password.js';

test('맞는 비밀번호만 통과하고, 같은 비밀번호라도 저장값은 매번 다름', async () => {
  const stored = await hashPassword('correct horse');
  assert.deepEqual(await verifyPassword('correct horse', stored), { valid: true, needsRehash: false });
  assert.deepEqual(await verifyPassword('wrong', stored), { valid: false, needsRehash: false });
  assert.notEqual(await hashPassword('correct horse'), stored);
});

test('모르는 형식의 저장값은 거부', async () => {
  for (const stored of [undefined, '', 'plain', 'scrypt$x', 'scrypt$16384$8$1$zz$zz']) assert.equal((await verifyPassword('x', stored)).valid, false);
});
