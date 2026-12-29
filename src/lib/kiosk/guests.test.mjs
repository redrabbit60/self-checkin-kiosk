import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOC_KINDS, KIND_IDS, SLOTS, isKind, requiredSlots } from './docKinds.js';
import { MAX_GUESTS, normalizeName, photoIdSlot, validateGuests } from './guests.js';

const id = (slot, n = 0, hex = 'a'.repeat(16), ext = 'jpg') => `${slot}-${n}-${hex}.${ext}`;

test('서류 종류마다 요구하는 사진 자리 (일본 신분증 1장, 한국 신분증은 보조 서류·여권과 3장)', () => {
  assert.deepEqual(requiredSlots('jp'), ['jp_id_card']);
  assert.deepEqual(requiredSlots('kr'), ['kr_id_card', 'support_doc', 'passport']);
  assert.deepEqual(requiredSlots('intl'), ['support_doc', 'passport']);
  assert.deepEqual(requiredSlots('nope'), []);
  assert.equal(isKind('constructor'), false);
});

test('표의 모든 자리는 SLOTS 에 있고, 종류·자리 이름은 파일 이름에 쓸 수 있는 모양', () => {
  for (const kind of KIND_IDS) {
    assert.ok(DOC_KINDS[kind].slots.length > 0);
    for (const slot of DOC_KINDS[kind].slots) {
      assert.ok(SLOTS[slot], slot);
      assert.match(slot, /^[a-z_]+$/);
    }
  }
});

test('이름: 공백을 정리하고 대문자로', () => {
  assert.equal(normalizeName('  hong   gil dong '), 'HONG GIL DONG');
});

test('사진 ID 에서 자리를 읽음. 모양이 다르면 null', () => {
  assert.equal(photoIdSlot(id('passport', 2)), 'passport');
  assert.equal(photoIdSlot(id('passport', 2, 'a'.repeat(16), 'png')), 'passport');
  assert.equal(photoIdSlot('../passport-0-aaaaaaaaaaaaaaaa.jpg'), null);
  assert.equal(photoIdSlot('unknown_slot-0-aaaaaaaaaaaaaaaa.jpg'), null);
  assert.equal(photoIdSlot('passport-0-aaaa.jpg'), null);
  assert.equal(photoIdSlot(null), null);
});

function guest(over = {}) {
  return { name: 'Hong Gildong', kind: 'jp', photos: { jp_id_card: id('jp_id_card') }, ...over };
}
const owned = (...ids) => new Set(ids);

test('이용자 검사: 맞으면 저장할 모양(번호는 null)과 쓰는 사진 ID 를 돌려줌', () => {
  const result = validateGuests([guest()], owned(id('jp_id_card')));
  assert.deepEqual(result, {
    ok: true,
    guests: [{ name: 'HONG GILDONG', kind: 'jp', idNumber: null, photos: { jp_id_card: id('jp_id_card') } }],
    photoIds: [id('jp_id_card')]
  });
});

test('이용자 검사: 한국 신분증은 3장이 모두 있어야 함', () => {
  const photos = { kr_id_card: id('kr_id_card'), support_doc: id('support_doc'), passport: id('passport') };
  const all = owned(...Object.values(photos));
  assert.equal(validateGuests([guest({ kind: 'kr', photos })], all).ok, true);
  const { passport, ...two } = photos;
  assert.deepEqual(validateGuests([guest({ kind: 'kr', photos: two })], all), { ok: false, error: 'missing_photo' });
});

test('이용자 검사: 필요한 자리 밖의 사진은 거절', () => {
  const photos = { jp_id_card: id('jp_id_card'), passport: id('passport') };
  assert.deepEqual(validateGuests([guest({ photos })], owned(...Object.values(photos))), { ok: false, error: 'unexpected_slot' });
});

test('이용자 검사: 이 체크인 폴더에 없는 사진 ID(다른 체크인의 것·꾸며 낸 것)는 거절', () => {
  assert.deepEqual(validateGuests([guest()], owned()), { ok: false, error: 'foreign_photo' });
  assert.deepEqual(validateGuests([guest()], owned(id('jp_id_card', 0, 'b'.repeat(16)))), { ok: false, error: 'foreign_photo' });
});

test('이용자 검사: 자리가 다른 사진을 끼워 넣을 수 없음 (여권 사진을 신분증 자리에)', () => {
  const passportPhoto = id('passport');
  assert.deepEqual(
    validateGuests([guest({ photos: { jp_id_card: passportPhoto } })], owned(passportPhoto)),
    { ok: false, error: 'foreign_photo' }
  );
});

test('이용자 검사: 같은 사진을 두 번 쓸 수 없음', () => {
  const shared = id('jp_id_card');
  assert.deepEqual(validateGuests([guest(), guest({ name: 'Kim' })], owned(shared)), { ok: false, error: 'duplicate_photo' });
});

test('이용자 검사: 사람 수는 1명 이상 4명까지', () => {
  assert.deepEqual(validateGuests([], owned()), { ok: false, error: 'no_guests' });
  assert.deepEqual(validateGuests('x', owned()), { ok: false, error: 'no_guests' });
  const five = Array.from({ length: MAX_GUESTS + 1 }, (_, i) => guest({ photos: { jp_id_card: id('jp_id_card', i % 4, String(i).repeat(16)) } }));
  assert.deepEqual(validateGuests(five, owned(...five.map((d) => d.photos.jp_id_card))), { ok: false, error: 'too_many_guests' });
  const four = five.slice(0, MAX_GUESTS);
  assert.equal(validateGuests(four, owned(...four.map((d) => d.photos.jp_id_card))).ok, true);
});

test('이용자 검사: 이름과 종류', () => {
  const ok = owned(id('jp_id_card'));
  assert.deepEqual(validateGuests([guest({ name: '   ' })], ok), { ok: false, error: 'bad_name' });
  assert.deepEqual(validateGuests([guest({ name: '홍길동' })], ok), { ok: false, error: 'bad_name' });
  assert.deepEqual(validateGuests([guest({ name: 'A'.repeat(61) })], ok), { ok: false, error: 'bad_name' });
  assert.deepEqual(validateGuests([guest({ kind: 'zzz' })], ok), { ok: false, error: 'bad_kind' });
  assert.deepEqual(validateGuests([null], ok), { ok: false, error: 'bad_name' });
});

test('신분증 번호 이어받기: 이름·종류가 같은 사람만, 같은 사람이 둘이면 앞에서부터 하나씩', async () => {
  const { carryOverIdNumbers, allIdNumbersEntered, withIdNumbers } = await import('./guests.js');
  const before = [
    { name: 'A', kind: 'jp', idNumber: '111', photos: {} },
    { name: 'A', kind: 'jp', idNumber: '222', photos: {} },
    { name: 'B', kind: 'jp', idNumber: null, photos: {} },
    { name: 'C', kind: 'kr', idNumber: '333', photos: {} }
  ];
  const next = [
    { name: 'C', kind: 'intl', idNumber: null, photos: {} },
    { name: 'A', kind: 'jp', idNumber: null, photos: {} },
    { name: 'B', kind: 'jp', idNumber: null, photos: {} },
    { name: 'A', kind: 'jp', idNumber: null, photos: {} },
    { name: 'A', kind: 'jp', idNumber: null, photos: {} }
  ];
  assert.deepEqual(carryOverIdNumbers(next, before).map((d) => d.idNumber), [null, '111', null, '222', null]);
  assert.deepEqual(before.map((d) => d.idNumber), ['111', '222', null, '333'], '받은 목록은 바꾸지 않음');

  assert.deepEqual(withIdNumbers(next.slice(0, 2), ['X', null]).map((d) => d.idNumber), ['X', null]);
  assert.equal(allIdNumbersEntered([]), false);
  assert.equal(allIdNumbersEntered([{ idNumber: 'X' }, { idNumber: '' }]), false);
  assert.equal(allIdNumbersEntered([{ idNumber: 'X' }, { idNumber: 'Y' }]), true);
});

test('이용자 이름: 영문 또는 가타카나만 (히라가나는 가타카나로 고침)', () => {
  const nameOf = (name) => validateGuests([guest({ name })], owned(id('jp_id_card')));
  assert.equal(nameOf('ヤマダ タロウ').guests[0].name, 'ヤマダ タロウ');
  assert.equal(nameOf('やまだ たろう').guests[0].name, 'ヤマダ タロウ');
  for (const bad of ['홍길동', '山田 太郎', 'HONG ヤマダ', '', '   ']) assert.equal(nameOf(bad).ok, false, bad);
});
