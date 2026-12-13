import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MIN_SIGNATURE_LENGTH, isSignatureDrawn, strokeLength } from './signature.js';

const line = (x0, y0, x1, y1, steps = 10) =>
  Array.from({ length: steps + 1 }, (_, i) => ({ x: x0 + ((x1 - x0) * i) / steps, y: y0 + ((y1 - y0) * i) / steps }));

test('획의 길이', () => {
  assert.equal(strokeLength([{ x: 0, y: 0 }]), 0);
  assert.equal(strokeLength(line(0, 0, 30, 40)), 50);
});

test('화면을 톡 친 것(점 하나·제자리)은 서명이 아님', () => {
  assert.equal(isSignatureDrawn([]), false);
  assert.equal(isSignatureDrawn([[{ x: 5, y: 5 }]]), false);
  assert.equal(isSignatureDrawn([[{ x: 5, y: 5 }, { x: 5, y: 5 }]]), false);
});

test('짧은 선은 서명이 아님', () => {
  assert.equal(isSignatureDrawn([line(0, 0, MIN_SIGNATURE_LENGTH - 10, 0)]), false);
});

test('충분히 긴 선·여러 획은 서명', () => {
  assert.equal(isSignatureDrawn([line(0, 0, 200, 0)]), true);
  assert.equal(isSignatureDrawn([line(0, 0, 80, 40), line(10, 60, 90, 20)]), true);
});

test('한 자리에서 문지른 것은 길어도 서명이 아님 (범위가 좁음)', () => {
  const scribble = Array.from({ length: 200 }, (_, i) => ({ x: i % 2 === 0 ? 0 : 5, y: 0 }));
  assert.ok(strokeLength(scribble) > MIN_SIGNATURE_LENGTH);
  assert.equal(isSignatureDrawn([scribble]), false);
});
