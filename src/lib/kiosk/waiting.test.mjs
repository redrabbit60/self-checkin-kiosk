import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STEPS } from './steps.js';
import { IDLE_MS, POLL_INTERVAL_MS, idleLimitOf, interpretStateResponse, isCheckinClosed, isIdleExempt } from './waiting.js';

test('2분 무입력 초기화: 결제를 기다리는 동안만 제외, 토큰이 끊기면 다시 대상', () => {
  assert.equal(isIdleExempt({ step: 'payment', waitExpired: false }), true);
  assert.equal(isIdleExempt({ step: 'payment', waitExpired: true }), false);
  for (const step of STEPS.filter((s) => s !== 'payment')) assert.equal(isIdleExempt({ step, waitExpired: false }), false, step);
});

test('결제 대기 중 서버 응답: done 이면 완료 화면, 토큰 만료·체크인 없음은 직원 문의, 나머지는 계속 기다림', () => {
  assert.equal(interpretStateResponse({ status: 200, data: { success: true, step: 'done' } }), 'done');
  assert.equal(interpretStateResponse({ status: 200, data: { success: true, step: 'payment' } }), 'wait');
  assert.equal(interpretStateResponse({ status: 401, data: { error: 'invalid_token' } }), 'expired');
  assert.equal(interpretStateResponse({ status: 404, data: { error: 'not_found' } }), 'expired');
  assert.equal(interpretStateResponse({ status: 500, data: {} }), 'wait');
  assert.equal(interpretStateResponse({ status: 502, data: undefined }), 'wait');
  // 키오스크 계정의 로그인이 끊긴 401 은 화면을 다시 불러오는 쪽(postJson)이 처리하므로 여기서는 기다림
  assert.equal(interpretStateResponse({ status: 401, data: { error: 'kiosk_session_expired' } }), 'wait');
});

test('약관을 읽는 동안에는 더 오래 기다림', () => {
  assert.equal(idleLimitOf({ readingTerms: false }), IDLE_MS);
  assert.ok(idleLimitOf({ readingTerms: true }) > IDLE_MS);
});

test('다시 눌러도 이어 갈 수 없는 응답과, 다시 시도하면 되는 응답', () => {
  assert.equal(isCheckinClosed({ status: 401, data: { error: 'invalid_token' } }), true);
  assert.equal(isCheckinClosed({ status: 409, data: { error: 'already_completed' } }), true);
  assert.equal(isCheckinClosed({ status: 502, data: { error: 'storage_failed' } }), false);
  assert.equal(isCheckinClosed({ status: 400, data: {} }), false);
});

test('물어보는 간격은 5초', () => {
  assert.equal(POLL_INTERVAL_MS, 5000);
});
