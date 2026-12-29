import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateNameKana } from '../customerValidation.js';
import { KEY, KEYBOARD_ROWS, pressKey } from './keyboard.js';

const type = (...keys) => keys.reduce(pressKey, '');

test('글자·띄어쓰기·지우기', () => {
  assert.equal(type(...'KIM'), 'KIM');
  assert.equal(type(KEY.SPACE, 'A', KEY.SPACE, KEY.SPACE, 'B'), 'A B');
  assert.equal(type('A', 'B', KEY.DELETE), 'A');
  assert.equal(type('A', 'B', KEY.CLEAR), '');
  assert.equal(type(KEY.DELETE), '');
});

test('탁점·반탁점: 다시 누르면 돌아가고, 서로 바뀌고, 붙지 않는 글자는 그대로', () => {
  assert.equal(type('タ', KEY.VOICED), 'ダ');
  assert.equal(type('タ', KEY.VOICED, KEY.VOICED), 'タ');
  assert.equal(type('ハ', KEY.VOICED, KEY.SEMI_VOICED), 'パ');
  assert.equal(type('ウ', KEY.VOICED), 'ヴ');
  assert.equal(type('ナ', KEY.VOICED), 'ナ');
  assert.equal(type('カ', KEY.SEMI_VOICED), 'カ');
  assert.equal(type('ー', KEY.VOICED), 'ー');
  assert.equal(type(KEY.VOICED), '');
});

test('작은 글자: 다시 누르면 돌아감', () => {
  assert.equal(type('シ', 'ヨ', KEY.SMALL), 'ショ');
  assert.equal(type('ツ', KEY.SMALL, KEY.SMALL), 'ツ');
  assert.equal(type('カ', KEY.SMALL), 'カ');
});

test('자판은 10칸이고, 화면의 키만으로 예약에 쓰는 후리가나를 넣을 수 있음', () => {
  for (const rows of Object.values(KEYBOARD_ROWS)) for (const row of rows) assert.ok(row.length <= 10);
  const keys = KEYBOARD_ROWS.kana.flat().filter(Boolean);
  assert.equal(new Set(keys).size, keys.length);
  assert.equal(keys.length, 47); // 46자(ア~ン) + 장음
  const typed = type('シ', KEY.VOICED, 'ユ', KEY.SMALL, 'ン', KEY.SPACE, 'ヘ', KEY.SEMI_VOICED, 'ー');
  assert.equal(typed, 'ジュン ペー');
  assert.equal(validateNameKana(typed), null);
});
