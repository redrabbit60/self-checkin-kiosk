import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGES, MESSAGES } from './messages.js';
import { formatDateTime, formatJpy, groupPhoneDigits } from './format.js';

test('3개 언어가 같은 키를 가짐', () => {
  const keys = (lang) => Object.keys(MESSAGES[lang]).sort();
  assert.deepEqual(LANGUAGES, ['ko', 'ja', 'en']);
  assert.deepEqual(keys('ja'), keys('ko'));
  assert.deepEqual(keys('en'), keys('ko'));
});

test('문구가 비어 있지 않음', () => {
  for (const lang of LANGUAGES) {
    for (const [key, value] of Object.entries(MESSAGES[lang])) {
      const text = typeof value === 'function' ? value(3, 4, '10:00') : value;
      assert.ok(String(text).trim().length > 0, `${lang}.${key}`);
    }
  }
});

test('한국어 문구는 정중한 말투 (문장 끝이 ~요 로 끝나는 것은 ~해 주세요 뿐)', () => {
  const text = Object.values(MESSAGES.ko).map((v) => (typeof v === 'function' ? v(3, 4, '10:00') : v)).join('\n');
  assert.equal(/(?<!주세)요[.\s]/.test(`${text}\n`), false);
});

test('날짜·금액 표시', () => {
  assert.equal(formatDateTime('ko', '2026-12-14', '10:00'), '12월 14일 10:00');
  assert.equal(formatDateTime('ja', '2026-12-04', '09:30'), '12月4日 09:30');
  assert.equal(formatDateTime('en', '2026-12-14', '10:00'), 'Dec 14, 10:00');
  assert.equal(formatDateTime('ko', 'bad', '10:00'), '');
  assert.equal(formatJpy(45600), '¥45,600');
});

test('입력 중인 전화번호를 띄어 보임', () => {
  assert.equal(groupPhoneDigits(''), '');
  assert.equal(groupPhoneDigits('090'), '090');
  assert.equal(groupPhoneDigits('0901'), '090 1');
  assert.equal(groupPhoneDigits('09012345678'), '090 1234 5678');
  assert.equal(groupPhoneDigits('0901234567890'), '090 1234 5678 90');
});

test('서류 종류·사진 자리의 문구가 3개 언어에 모두 있음', async () => {
  const { DOC_KINDS, SLOTS } = await import('./docKinds.js');
  const keys = [...Object.values(DOC_KINDS), ...Object.values(SLOTS)].map((entry) => entry.labelKey);
  assert.ok(keys.length >= 7);
  for (const lang of LANGUAGES) for (const key of keys) assert.ok(String(MESSAGES[lang][key] ?? '').trim(), `${lang}.${key}`);
});

test('정해진 말: 직원은 「직원」(「스태프」 아님)', () => {
  const text = Object.values(MESSAGES.ko).map((v) => (typeof v === 'function' ? v(3, 4, '10:00') : v)).join('\n');
  assert.equal(text.includes('스태프'), false);
});
