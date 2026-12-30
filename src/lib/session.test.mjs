import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decodeSession, encodeSession } from './session.js';

const secret = 'test-secret';
const now = new Date('2026-12-30T00:00:00Z');
const cookie = encodeSession({ id: 1, role: 'kiosk', password: 'x' }, { now, ttlMs: 1000, secret });

test('만료 전의 세션은 ID 와 권한만 돌려줌', () => {
  assert.deepEqual(decodeSession(cookie, { now, secret }), { id: 1, role: 'kiosk' });
});

test('만료·다른 키·변조·이상한 값은 거부', () => {
  assert.equal(decodeSession(cookie, { now: new Date(now.getTime() + 1000), secret }), null);
  assert.equal(decodeSession(cookie, { now, secret: 'other' }), null);
  const forged = Buffer.from(JSON.stringify({ id: 1, role: 'admin', expiresAt: now.getTime() + 1000 })).toString('base64url');
  assert.equal(decodeSession(`${forged}.${cookie.split('.')[1]}`, { now, secret }), null);
  for (const value of [undefined, '', 'x', 'a.b.c', `${cookie}.x`]) assert.equal(decodeSession(value, { now, secret }), null);
});
