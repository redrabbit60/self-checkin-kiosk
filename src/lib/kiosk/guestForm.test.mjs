import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_GUESTS, buildSubmission, canSubmitGuests, isUploading, missingFields, newGuest, previewUrlsOf, updateGuests } from './guestForm.js';
import { MAX_GUESTS } from './guests.js';

const apply = (guests, ...changes) => changes.reduce(updateGuests, guests);
const photo = (key, slot, id, nonce = 1) => [
  { type: 'photoStart', key, slot, nonce, previewUrl: `blob:${slot}${nonce}` },
  { type: 'photoDone', key, slot, nonce, photoId: id }
];

test('처음에는 이용자 1명. 최대 4명까지 늘고, 마지막 1명은 지울 수 없음', () => {
  assert.equal(INITIAL_GUESTS.length, 1);
  let guests = INITIAL_GUESTS;
  for (let i = 0; i < 6; i++) guests = updateGuests(guests, { type: 'add' });
  assert.equal(guests.length, MAX_GUESTS);
  assert.deepEqual(guests.map((d) => d.key), ['1', '2', '3', '4']);
  guests = updateGuests(guests, { type: 'remove', key: '2' });
  assert.deepEqual(guests.map((d) => d.key), ['1', '3', '4']);
  assert.equal(updateGuests(guests, { type: 'add' }).at(-1).key, '5', '지운 번호를 다시 쓰지 않음');
  assert.equal(updateGuests(INITIAL_GUESTS, { type: 'remove', key: '1' }).length, 1);
});

test('종류를 바꾸면 찍은 사진이 비워지고, 같은 종류를 다시 누르면 그대로', () => {
  let guests = apply(INITIAL_GUESTS, { type: 'kind', key: '1', kind: 'jp' }, ...photo('1', 'jp_id_card', 'x.jpg'));
  assert.equal(guests[0].photos.jp_id_card.status, 'ok');
  assert.equal(updateGuests(guests, { type: 'kind', key: '1', kind: 'jp' })[0].photos.jp_id_card.status, 'ok');
  guests = updateGuests(guests, { type: 'kind', key: '1', kind: 'kr' });
  assert.deepEqual(guests[0].photos, {});
});

test('올리는 사이에 다시 찍으면 먼저 올린 사진의 결과는 무시 (nonce)', () => {
  let guests = apply(INITIAL_GUESTS, { type: 'kind', key: '1', kind: 'jp' }, { type: 'photoStart', key: '1', slot: 'jp_id_card', nonce: 1, previewUrl: 'blob:1' });
  guests = apply(guests, { type: 'photoStart', key: '1', slot: 'jp_id_card', nonce: 2, previewUrl: 'blob:2' });
  guests = updateGuests(guests, { type: 'photoDone', key: '1', slot: 'jp_id_card', nonce: 1, photoId: 'old.jpg' });
  assert.equal(guests[0].photos.jp_id_card.status, 'uploading');
  guests = updateGuests(guests, { type: 'photoDone', key: '1', slot: 'jp_id_card', nonce: 2, photoId: 'new.jpg' });
  assert.equal(guests[0].photos.jp_id_card.photoId, 'new.jpg');
});

test('이용자를 지운 뒤 도착한 업로드 결과는 무시', () => {
  const guests = apply(INITIAL_GUESTS, { type: 'add' }, { type: 'remove', key: '2' });
  assert.deepEqual(updateGuests(guests, { type: 'photoDone', key: '2', slot: 'passport', nonce: 1, photoId: 'x.jpg' }), guests);
});

test('실패한 사진은 error 로 두고 다시 찍을 수 있음', () => {
  const guests = apply(INITIAL_GUESTS, { type: 'kind', key: '1', kind: 'jp' }, ...photo('1', 'jp_id_card', null));
  assert.equal(guests[0].photos.jp_id_card.status, 'error');
});

function readyGuest(key, name, kind, ids) {
  let guests = [newGuest(key)];
  guests = apply(guests, { type: 'name', key, value: name }, { type: 'kind', key, kind });
  for (const [slot, id] of Object.entries(ids)) guests = apply(guests, ...photo(key, slot, id));
  return guests[0];
}

test('보낼 수 있는 때: 이름·종류·필요한 사진이 모두 올라간 이용자만 있을 때, 올리는 중이 아닐 때', () => {
  const jp = readyGuest('1', 'Hong', 'jp', { jp_id_card: 'a.jpg' });
  assert.equal(canSubmitGuests([jp]), true);
  const kr = readyGuest('2', 'Kim', 'kr', { kr_id_card: 'b.jpg', support_doc: 'c.jpg' });
  assert.equal(canSubmitGuests([jp, kr]), false, '여권이 빠짐');
  assert.equal(canSubmitGuests([readyGuest('1', '', 'jp', { jp_id_card: 'a.jpg' })]), false, '이름이 없음');
  assert.equal(canSubmitGuests([readyGuest('1', '홍길동', 'jp', { jp_id_card: 'a.jpg' })]), false, '영문이 아님');
  assert.equal(canSubmitGuests([newGuest('1')]), false);
  const retaking = updateGuests([jp], { type: 'photoStart', key: '1', slot: 'jp_id_card', nonce: 9, previewUrl: 'blob:9' });
  assert.equal(isUploading(retaking), true);
  assert.equal(canSubmitGuests(retaking), false, '다시 찍어 올리는 중에는 보낼 수 없음');
});

test('남은 항목: 넣은 것부터 빠지고, 종류를 고르면 그 종류의 사진이 나타남', () => {
  assert.deepEqual(missingFields(newGuest('1')), ['name', 'kind']);
  assert.deepEqual(missingFields(readyGuest('1', 'Kim', 'kr', { support_doc: 'a.jpg' })), ['kr_id_card', 'passport']);
  assert.deepEqual(missingFields(readyGuest('1', 'Kim', 'jp', { jp_id_card: null })), ['jp_id_card'], '올리지 못한 사진은 남은 것으로 침');
  assert.deepEqual(missingFields(readyGuest('1', 'Kim', 'jp', { jp_id_card: 'a.jpg' })), []);
});

test('서버로 보내는 모양: 미리보기 주소 없이 이름(대문자)·종류·사진 ID 만', () => {
  const kr = readyGuest('1', ' kim  min ', 'kr', { kr_id_card: 'a.jpg', support_doc: 'b.jpg', passport: 'c.jpg' });
  assert.deepEqual(buildSubmission([kr]), [{ name: 'KIM MIN', kind: 'kr', photos: { kr_id_card: 'a.jpg', support_doc: 'b.jpg', passport: 'c.jpg' } }]);
  assert.deepEqual(previewUrlsOf([kr]).sort(), ['blob:kr_id_card1', 'blob:passport1', 'blob:support_doc1']);
});
