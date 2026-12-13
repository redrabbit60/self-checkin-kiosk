import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIRST_STEP, STEPS, canTransition, deriveStep, nextStep } from './steps.js';

test('단계의 순서', () => {
  assert.deepEqual(STEPS, ['language', 'lookup', 'verify', 'review', 'idCards', 'agree', 'payment', 'done']);
  assert.equal(FIRST_STEP, 'language');
});

test('앞으로는 한 칸씩만', () => {
  assert.equal(canTransition('language', 'lookup'), true);
  assert.equal(canTransition('lookup', 'verify'), true);
  assert.equal(canTransition('verify', 'review'), true);
  assert.equal(canTransition('language', 'verify'), false);
  assert.equal(canTransition('lookup', 'review'), false);
  assert.equal(canTransition('review', 'agree'), false);
});

test('뒤로는 본인 확인 전까지, 그리고 확인 ↔ 신분증 ↔ 동의 사이, 처음으로는 어디서든', () => {
  assert.equal(canTransition('idCards', 'review'), true);
  assert.equal(canTransition('agree', 'idCards'), true);
  assert.equal(canTransition('agree', 'review'), false);
  assert.equal(canTransition('payment', 'agree'), false);
  assert.equal(canTransition('verify', 'lookup'), true);
  assert.equal(canTransition('lookup', 'language'), true);
  assert.equal(canTransition('review', 'verify'), false);
  assert.equal(canTransition('payment', 'agree'), false);
  for (const step of STEPS) assert.equal(canTransition(step, 'language'), true, step);
});

test('모르는 단계는 이동 불가', () => {
  assert.equal(canTransition('nope', 'lookup'), false);
  assert.equal(canTransition('lookup', 'nope'), false);
  assert.equal(nextStep('nope'), null);
});

test('다음 단계', () => {
  assert.equal(nextStep('review'), 'idCards');
  assert.equal(nextStep('done'), null);
});

test('저장된 체크인이 증명하는 단계', () => {
  const base = { guestsJson: '[]', agreedAt: null, paidAt: null, completedAt: null };
  assert.equal(deriveStep(null), null);
  assert.equal(deriveStep(base), 'review');
  assert.equal(deriveStep({ ...base, guestsJson: '[{"name":"A"}]' }), 'agree');
  assert.equal(deriveStep({ ...base, guestsJson: '[{"name":"A"}]', agreedAt: new Date() }), 'payment');
  assert.equal(deriveStep({ ...base, paidAt: new Date() }), 'done');
  assert.equal(deriveStep({ ...base, completedAt: new Date() }), 'done');
  assert.equal(deriveStep({ ...base, guestsJson: 'not json' }), 'review');
});
