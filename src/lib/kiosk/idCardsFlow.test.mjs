import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryDb, memoryStore } from './__fixtures__/memoryIdDocs.mjs';
import { submitAgreement, submitIdCards, uploadPhoto } from './idCardsFlow.js';
import { MAX_FILES_PER_CHECKIN, MAX_PHOTO_BYTES } from './uploadRules.js';
import { termsFor } from './terms.js';
import { deriveStep } from './steps.js';

const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2]);
const dataUrl = `data:image/png;base64,${Buffer.from(PNG).toString('base64')}`;

function setup(checkinOver = {}) {
  const row = { id: 7, language: 'ko', guestsJson: '[]', agreedAt: null, termsVersion: null, signaturePath: null, paidAt: null, completedAt: null, ...checkinOver };
  const db = memoryDb([row]);
  // checkin 은 읽을 때마다 DB 의 지금 값을 복사해 줌 (요청마다 DB 에서 새로 읽는 것과 같음)
  return { db, store: memoryStore(), get checkin() { return { ...db.rows[0] }; } };
}

async function upload(ctx, slot = 'jp_id_card', guestIndex = 0, bytes = JPEG) {
  return uploadPhoto({ store: ctx.store, checkin: ctx.checkin, slot, guestIndex, bytes });
}

test('사진 올리기: 체크인 폴더에 저장하고 파일 이름을 사진 ID 로 돌려줌', async () => {
  const ctx = setup();
  const result = await upload(ctx);
  assert.equal(result.ok, true);
  assert.match(result.photoId, /^jp_id_card-0-[0-9a-f]{16}\.jpg$/);
  assert.equal(ctx.store.files.get(`checkins/7/${result.photoId}`).contentType, 'image/jpeg');
});

test('사진 올리기: 종류는 파일에 붙은 이름이 아니라 내용으로 정함', async () => {
  const ctx = setup();
  const result = await upload(ctx, 'passport', 1, PNG);
  assert.match(result.photoId, /\.png$/);
  assert.deepEqual(await upload(ctx, 'passport', 0, Buffer.from('<svg xmlns=')), { ok: false, error: 'bad_file_type', status: 415 });
});

test('사진 올리기: 모르는 자리·이용자 순번·빈 파일·너무 큰 파일은 거절', async () => {
  const ctx = setup();
  assert.equal((await upload(ctx, 'selfie')).error, 'bad_slot');
  assert.equal((await upload(ctx, 'jp_id_card', 4)).error, 'bad_guest');
  assert.equal((await upload(ctx, 'jp_id_card', 1.5)).error, 'bad_guest');
  assert.equal((await upload(ctx, 'jp_id_card', 0, new Uint8Array())).error, 'empty_file');
  const big = new Uint8Array(MAX_PHOTO_BYTES + 1);
  big.set(JPEG);
  assert.deepEqual(await upload(ctx, 'jp_id_card', 0, big), { ok: false, error: 'file_too_large', status: 413 });
  assert.equal(ctx.store.files.size, 0);
});

test('사진 올리기: 한 체크인에 올려 둘 수 있는 수를 넘으면 거절', async () => {
  const ctx = setup();
  for (let i = 0; i < MAX_FILES_PER_CHECKIN; i++) ctx.store.files.set(`checkins/7/x${i}.jpg`, {});
  assert.deepEqual(await upload(ctx), { ok: false, error: 'too_many_files', status: 429 });
});

test('이용자 저장: 모든 자리에 이 체크인의 사진이 있으면 guestsJson 에 적고 안 쓰는 사진은 지움', async () => {
  const ctx = setup();
  const before = (await upload(ctx)).photoId; // 다시 찍기 전의 사진
  const retaken = (await upload(ctx)).photoId;
  const result = await submitIdCards({ ...ctx, guests: [{ name: 'hong', kind: 'jp', photos: { jp_id_card: retaken } }] });
  assert.deepEqual(result, { ok: true });
  assert.deepEqual(JSON.parse(ctx.checkin.guestsJson), [{ name: 'HONG', kind: 'jp', idNumber: null, photos: { jp_id_card: retaken } }]);
  assert.deepEqual(await ctx.store.listFiles(7), [retaken]);
  assert.equal(deriveStep(ctx.checkin), 'agree');
  assert.notEqual(before, retaken);
});

test('이용자 저장: 같은 내용을 다시 보내도 같은 결과', async () => {
  const ctx = setup();
  const photoId = (await upload(ctx)).photoId;
  const guests = [{ name: 'HONG', kind: 'jp', photos: { jp_id_card: photoId } }];
  await submitIdCards({ ...ctx, guests });
  const first = ctx.checkin.guestsJson;
  assert.deepEqual(await submitIdCards({ ...ctx, guests }), { ok: true });
  assert.equal(ctx.checkin.guestsJson, first);
  assert.deepEqual(await ctx.store.listFiles(7), [photoId]);
});

test('이용자 저장: 빠진 자리·남의 체크인 사진·너무 많은 사람은 거절하고 DB 를 바꾸지 않음', async () => {
  const ctx = setup();
  const mine = (await upload(ctx)).photoId;
  ctx.store.files.set('checkins/8/jp_id_card-0-aaaaaaaaaaaaaaaa.jpg', {}); // 다른 체크인의 파일
  const cases = [
    [[{ name: 'A', kind: 'jp', photos: { jp_id_card: mine, passport: mine } }], 'unexpected_slot'],
    [[{ name: 'A', kind: 'jp', photos: {} }], 'missing_photo'],
    [[{ name: 'A', kind: 'jp', photos: { jp_id_card: 'jp_id_card-0-aaaaaaaaaaaaaaaa.jpg' } }], 'foreign_photo'],
    [[], 'no_guests'],
    [Array.from({ length: 5 }, () => ({ name: 'A', kind: 'jp', photos: { jp_id_card: mine } })), 'too_many_guests']
  ];
  for (const [guests, error] of cases) {
    assert.deepEqual(await submitIdCards({ ...ctx, guests }), { ok: false, error, status: 400 });
  }
  assert.equal(ctx.checkin.guestsJson, '[]');
  assert.ok(ctx.store.files.has(`checkins/7/${mine}`), '거절했으면 파일도 그대로');
});

test('약관 동의: 이용자가 없으면 거절', async () => {
  const ctx = setup();
  assert.deepEqual(await submitAgreement({ ...ctx, accepted: true, signature: dataUrl }), { ok: false, error: 'guests_required', status: 409 });
  assert.equal(ctx.store.files.size, 0);
});

async function withGuest() {
  const ctx = setup();
  const photoId = (await upload(ctx)).photoId;
  await submitIdCards({ ...ctx, guests: [{ name: 'HONG', kind: 'jp', photos: { jp_id_card: photoId } }] });
  ctx.photoId = photoId;
  return ctx;
}

test('약관 동의: 동의 체크가 없거나 서명이 PNG 가 아니면 거절', async () => {
  const ctx = await withGuest();
  assert.equal((await submitAgreement({ ...ctx, accepted: false, signature: dataUrl })).error, 'not_accepted');
  assert.equal((await submitAgreement({ ...ctx, accepted: 'true', signature: dataUrl })).error, 'not_accepted');
  assert.equal((await submitAgreement({ ...ctx, accepted: true, signature: 'data:image/png;base64,AAAA' })).error, 'bad_signature');
  assert.equal((await submitAgreement({ ...ctx, accepted: true, signature: undefined })).error, 'bad_signature');
  assert.equal(ctx.checkin.agreedAt, null);
});

test('약관 동의: 서명을 비공개 폴더에 저장하고 동의 시각·약관의 판을 적음 → 결제 단계', async () => {
  const ctx = await withGuest();
  const now = new Date('2026-12-14T01:00:00Z');
  assert.deepEqual(await submitAgreement({ ...ctx, accepted: true, signature: dataUrl, now }), { ok: true });
  assert.equal(ctx.checkin.agreedAt, now);
  assert.equal(ctx.checkin.termsVersion, termsFor('ko').version);
  assert.match(ctx.checkin.signaturePath, /^checkins\/7\/signature-[0-9a-f]{16}\.png$/);
  assert.equal(ctx.store.files.get(ctx.checkin.signaturePath).contentType, 'image/png');
  assert.equal(deriveStep(ctx.checkin), 'payment');
});

test('약관 동의: 다시 서명하면 전의 서명 파일을 지우고 새 파일만 남김', async () => {
  const ctx = await withGuest();
  await submitAgreement({ ...ctx, accepted: true, signature: dataUrl });
  const first = ctx.checkin.signaturePath;
  await submitAgreement({ ...ctx, accepted: true, signature: dataUrl });
  assert.notEqual(ctx.checkin.signaturePath, first);
  assert.equal(ctx.store.files.has(first), false);
  assert.equal(ctx.store.files.has(ctx.checkin.signaturePath), true);
});

test('이용자를 고치면 전의 동의·서명은 무효 (다시 서명해야 함). 서명 파일도 지움', async () => {
  const ctx = await withGuest();
  await submitAgreement({ ...ctx, accepted: true, signature: dataUrl });
  const signature = ctx.checkin.signaturePath;
  const next = (await upload(ctx, 'jp_id_card', 1)).photoId;
  await submitIdCards({ ...ctx, guests: [{ name: 'HONG', kind: 'jp', photos: { jp_id_card: next } }] });
  assert.equal(ctx.checkin.agreedAt, null);
  assert.equal(ctx.checkin.signaturePath, null);
  assert.equal(ctx.store.files.has(signature), false);
  assert.equal(deriveStep(ctx.checkin), 'agree');
});

test('이용자 다시 저장: 이름·서류 종류가 그대로인 사람의 신분증 번호(직원이 넣은 값)는 이어 받고, 바뀐 사람은 비움', async () => {
  const ctx = await withGuest();
  const second = (await upload(ctx, 'jp_id_card', 1)).photoId;
  await submitIdCards({ ...ctx, guests: [
    { name: 'HONG', kind: 'jp', photos: { jp_id_card: ctx.photoId } },
    { name: 'KIM', kind: 'jp', photos: { jp_id_card: second } }
  ] });
  const staffEntered = JSON.parse(ctx.checkin.guestsJson).map((d, i) => ({ ...d, idNumber: `NO-${i}` }));
  ctx.db.rows[0] = { ...ctx.db.rows[0], guestsJson: JSON.stringify(staffEntered) };

  const retaken = (await upload(ctx, 'jp_id_card', 0)).photoId;
  const result = await submitIdCards({ ...ctx, guests: [
    { name: 'hong', kind: 'jp', photos: { jp_id_card: retaken } },
    { name: 'KIM', kind: 'kr', photos: { kr_id_card: (await upload(ctx, 'kr_id_card', 1)).photoId, support_doc: (await upload(ctx, 'support_doc', 1)).photoId, passport: (await upload(ctx, 'passport', 1)).photoId } }
  ] });
  assert.deepEqual(result, { ok: true });
  assert.deepEqual(JSON.parse(ctx.checkin.guestsJson).map((d) => d.idNumber), ['NO-0', null]);
});

test('결제를 받은 체크인은 이용자·동의의 저장을 거절 (409 already_completed). 기록은 바꾸지 않음', async () => {
  const ctx = await withGuest();
  await submitAgreement({ ...ctx, accepted: true, signature: dataUrl });
  ctx.db.rows[0] = { ...ctx.db.rows[0], paidAt: new Date(), completedAt: new Date() };
  const before = ctx.checkin;
  const photoId = (await upload(ctx, 'jp_id_card', 1)).photoId;
  const rejected = { ok: false, error: 'already_completed', status: 409 };
  assert.deepEqual(await submitIdCards({ ...ctx, guests: [{ name: 'LEE', kind: 'jp', photos: { jp_id_card: photoId } }] }), rejected);
  assert.deepEqual(await submitAgreement({ ...ctx, accepted: true, signature: dataUrl }), rejected);
  assert.deepEqual(ctx.checkin, before);
});

test('결제를 받은 순간과 겹친 저장은 쓰는 쪽의 조건에서 막힘 (읽을 때는 아직 열려 있던 체크인)', async () => {
  const ctx = await withGuest();
  const stale = ctx.checkin; // 고객 요청이 읽은 값
  ctx.db.rows[0] = { ...ctx.db.rows[0], paidAt: new Date(), completedAt: new Date() }; // 그 사이에 직원이 결제를 받음
  const photoId = (await upload({ ...ctx, checkin: stale }, 'jp_id_card', 1)).photoId;
  const before = ctx.checkin.guestsJson;
  assert.equal((await submitIdCards({ db: ctx.db, store: ctx.store, checkin: stale, guests: [{ name: 'LEE', kind: 'jp', photos: { jp_id_card: photoId } }] })).error, 'already_completed');
  assert.equal((await submitAgreement({ db: ctx.db, store: ctx.store, checkin: stale, accepted: true, signature: dataUrl })).error, 'already_completed');
  assert.equal(ctx.checkin.guestsJson, before);
  assert.deepEqual((await ctx.store.listFiles(7)).filter((n) => n.startsWith('signature-')), [], '쓰지 않은 서명 파일은 지움');
});
