import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOKEN_TTL_MS, createCheckinToken, verifyCheckinToken } from './token.js';

const NOW = new Date('2026-12-14T01:00:00Z');
const secret = 'test-secret';
const token = createCheckinToken({ checkinId: 42, userId: 5, now: NOW, secret });

test('같은 키오스크 계정에서 만료 전이면 체크인 ID 를 돌려줌', () => {
  assert.deepEqual(verifyCheckinToken(token, { userId: 5, now: NOW, secret }), { checkinId: 42 });
});

test('토큰에는 체크인 ID 가 그대로 읽히지 않는 형식 (예약 정보 없음)', () => {
  const payload = JSON.parse(Buffer.from(token.split('.')[0], 'base64url').toString());
  assert.deepEqual(Object.keys(payload).sort(), ['c', 'e', 'u']);
});

test('다른 키오스크 계정·만료·다른 키·변조는 거부', () => {
  assert.equal(verifyCheckinToken(token, { userId: 6, now: NOW, secret }), null);
  assert.equal(verifyCheckinToken(token, { userId: 5, now: new Date(NOW.getTime() + TOKEN_TTL_MS + 1), secret }), null);
  assert.equal(verifyCheckinToken(token, { userId: 5, now: NOW, secret: 'other' }), null);
  const [payload, sig] = token.split('.');
  const forged = Buffer.from(JSON.stringify({ c: 43, u: 5, e: NOW.getTime() + 1000 })).toString('base64url');
  assert.equal(verifyCheckinToken(`${forged}.${sig}`, { userId: 5, now: NOW, secret }), null);
  assert.equal(verifyCheckinToken(`${payload}.`, { userId: 5, now: NOW, secret }), null);
});

test('이상한 입력은 거부', () => {
  for (const bad of [undefined, null, 5, '', 'abc', '.', 'a.b']) {
    assert.equal(verifyCheckinToken(bad, { userId: 5, now: NOW, secret }), null);
  }
  assert.equal(verifyCheckinToken(token, { userId: 5, now: NOW, secret: null }), null);
});
