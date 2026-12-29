import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_STATE, kioskReducer } from './state.js';

const run = (state, ...actions) => actions.reduce(kioskReducer, state);

test('처음 화면으로: 입력·토큰·예약 내용을 모두 지움', () => {
  const used = { ...INITIAL_STATE, step: 'review', lang: 'ja', phone: '09012345678', nameKind: 'kana', surname: 'ヤマダ', token: 'secret', review: { spaceName: 'x' } };
  const { visit, ...cleared } = run(used, { type: 'reset' });
  const { visit: firstVisit, ...initial } = INITIAL_STATE;
  assert.deepEqual(cleared, initial);
  assert.notEqual(visit, firstVisit);
});

test('답을 기다리는 사이에 처음 화면으로 돌아갔으면, 늦게 온 답은 다음 손님의 화면에 들어가지 않음', () => {
  const waiting = { ...INITIAL_STATE, step: 'verify', lang: 'ko', busy: true };
  const patch = { token: 'secret', review: { spaceName: '스튜디오 A' } };
  const next = run(waiting, { type: 'reset' }, { type: 'go', to: 'lookup', patch: { lang: 'en' } });
  for (const late of [{ type: 'go', to: 'review', patch }, { type: 'resume', to: 'payment', patch }, { type: 'fail', error: 'x' }]) {
    assert.equal(kioskReducer(next, { ...late, visit: waiting.visit }), next, late.type);
  }
  assert.equal(kioskReducer(waiting, { type: 'go', to: 'review', patch, visit: waiting.visit }).token, 'secret');
});
