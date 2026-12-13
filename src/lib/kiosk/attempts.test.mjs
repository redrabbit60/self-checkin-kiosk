import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ATTEMPT_LIMIT, LOCK_MS, evaluateLock } from './attempts.js';

const NOW = new Date('2026-12-14T01:00:00Z');
const ago = (minutes, success = false) => ({ createdAt: new Date(NOW.getTime() - minutes * 60_000), success });

test('실패가 5번 미만이면 잠기지 않음', () => {
  assert.deepEqual(evaluateLock([], NOW), { locked: false, retryAfterMs: 0, remaining: ATTEMPT_LIMIT });
  assert.equal(evaluateLock([ago(1), ago(2), ago(3), ago(4)], NOW).remaining, 1);
  assert.equal(evaluateLock([ago(1), ago(2), ago(3), ago(4)], NOW).locked, false);
});

test('10분 안에 5번 실패하면 잠기고, 마지막 실패에서 10분 뒤에 풀림', () => {
  const lock = evaluateLock([ago(1), ago(2), ago(3), ago(4), ago(5)], NOW);
  assert.equal(lock.locked, true);
  assert.equal(lock.retryAfterMs, LOCK_MS - 60_000);
});

test('성공한 시도는 세지 않음', () => {
  assert.equal(evaluateLock([ago(1), ago(2), ago(3), ago(4), ago(5, true), ago(6, true)], NOW).locked, false);
});

test('10분보다 오래된 실패는 세지 않음 (잠금도 풀림)', () => {
  assert.equal(evaluateLock([ago(1), ago(2), ago(3), ago(4), ago(11)], NOW).locked, false);
  const later = new Date(NOW.getTime() + 10 * 60_000);
  assert.equal(evaluateLock([ago(1), ago(2), ago(3), ago(4), ago(5)], later).locked, false);
});

test('다른 사람의 늦은 실패로 잠금이 길어지지 않음: 풀리는 시각은 마지막 실패 + 10분', () => {
  const lock = evaluateLock([ago(0), ago(2), ago(4), ago(6), ago(8)], NOW);
  assert.equal(lock.locked, true);
  assert.equal(lock.retryAfterMs, LOCK_MS);
});
