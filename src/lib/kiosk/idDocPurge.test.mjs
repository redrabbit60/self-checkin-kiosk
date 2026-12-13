import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memoryDb, memoryStore } from './__fixtures__/memoryIdDocs.mjs';
import { purgeCheckinForBooking, purgeExpiredPhotos, purgeOrphanFolders } from './idDocPurge.js';

const guests = JSON.stringify([{ name: 'HONG', kind: 'kr', idNumber: '123', photos: { kr_id_card: 'a.jpg', passport: 'b.jpg' } }]);

function row(id, endDate, over = {}) {
  return { id, bookingId: id * 10, guestsJson: guests, signaturePath: `checkins/${id}/signature-x.png`, booking: { endDate }, ...over };
}
function filesFor(...ids) {
  const files = {};
  for (const id of ids) for (const name of ['a.jpg', 'b.jpg', 'extra.jpg', 'signature-x.png']) files[`checkins/${id}/${name}`] = {};
  return files;
}
const NOW = (date) => new Date(`${date}T03:00:00+09:00`);

test('30일 정리: 29일째는 그대로, 30일째에 사진을 모두 지우고(올리다 만 것도) 서명은 남김', async () => {
  const db = memoryDb([row(1, '2026-01-01')]);
  const store = memoryStore(filesFor(1));

  let result = await purgeExpiredPhotos({ db, store, now: NOW('2026-01-30') });
  assert.deepEqual(result, { deleted: 0, failures: [] });
  assert.equal(store.files.size, 4);

  result = await purgeExpiredPhotos({ db, store, now: NOW('2026-01-31') });
  assert.deepEqual(result, { deleted: 3, failures: [] });
  assert.deepEqual([...store.files.keys()], ['checkins/1/signature-x.png']);
  assert.deepEqual(JSON.parse(db.rows[0].guestsJson), [{ name: 'HONG', kind: 'kr', idNumber: '123', photos: {} }]);
  assert.equal(db.rows[0].signaturePath, 'checkins/1/signature-x.png');
});

test('30일 정리: 다시 돌려도 결과가 같고, 이미 정리한 체크인의 폴더는 다시 살펴보지 않음', async () => {
  const db = memoryDb([row(1, '2026-01-01')]);
  const store = memoryStore(filesFor(1));
  await purgeExpiredPhotos({ db, store, now: NOW('2026-02-01') });
  const json = db.rows[0].guestsJson;
  let listed = 0;
  const original = store.listFiles;
  store.listFiles = async (id) => { listed++; return original(id); };
  assert.deepEqual(await purgeExpiredPhotos({ db, store, now: NOW('2026-02-02') }), { deleted: 0, failures: [] });
  assert.equal(listed, 0);
  assert.equal(db.rows[0].guestsJson, json);
});

test('30일 정리: 파일을 못 지우면 DB 의 사진 ID 를 그대로 두고 실패로 알림 → 다음 날 다시', async () => {
  const db = memoryDb([row(1, '2026-01-01'), row(2, '2026-01-01')]);
  const store = memoryStore(filesFor(1, 2));
  store.failRemove = true;
  const failed = await purgeExpiredPhotos({ db, store, now: NOW('2026-02-01') });
  assert.equal(failed.deleted, 0);
  assert.equal(failed.failures.length, 2);
  assert.equal(db.rows[0].guestsJson, guests);
  store.failRemove = false;
  const retried = await purgeExpiredPhotos({ db, store, now: NOW('2026-02-02') });
  assert.equal(retried.failures.length, 0);
  assert.equal(retried.deleted, 6);
});

test('5년 뒤 예약을 가릴 때(마스킹): 사진·서명을 모두 지우고 이름·번호를 가림, 행은 남음', async () => {
  const db = memoryDb([row(1, '2020-01-01'), row(2, '2020-01-01')]);
  const store = memoryStore(filesFor(1, 2));
  assert.equal(await purgeCheckinForBooking({ db, store, bookingId: 10, keepRow: true }), 4);
  assert.deepEqual([...store.files.keys()].filter((p) => p.startsWith('checkins/1/')), []);
  assert.equal([...store.files.keys()].filter((p) => p.startsWith('checkins/2/')).length, 4, '다른 체크인은 그대로');
  assert.deepEqual(JSON.parse(db.rows[0].guestsJson), [{ name: '***', kind: 'kr', idNumber: '***', photos: {} }]);
  assert.equal(db.rows[0].signaturePath, null);
  assert.equal(await purgeCheckinForBooking({ db, store, bookingId: 10, keepRow: true }), 0, '다시 해도 같음');
});

test('예약을 지울 때(삭제 방식): 파일만 지움 (행은 예약과 함께 사라짐)', async () => {
  const db = memoryDb([row(1, '2020-01-01')]);
  const store = memoryStore(filesFor(1));
  await purgeCheckinForBooking({ db, store, bookingId: 10, keepRow: false });
  assert.equal(store.files.size, 0);
  assert.equal(db.rows[0].guestsJson, guests);
});

test('체크인이 없는 예약은 아무것도 안 함. 파일을 못 지우면 throw (예약 파기를 미룸)', async () => {
  const db = memoryDb([row(1, '2020-01-01')]);
  const store = memoryStore(filesFor(1));
  assert.equal(await purgeCheckinForBooking({ db, store, bookingId: 999, keepRow: true }), 0);
  store.failRemove = true;
  await assert.rejects(purgeCheckinForBooking({ db, store, bookingId: 10, keepRow: true }), /storage down/);
  assert.equal(db.rows[0].guestsJson, guests, '파일이 남았으면 문자도 그대로');
});

test('행이 없는 폴더(예약을 지워 체크인이 사라진 것)의 파일을 지움', async () => {
  const db = memoryDb([row(1, '2026-12-01')]);
  const store = memoryStore({ ...filesFor(1), ...filesFor(5, 6) });
  const result = await purgeOrphanFolders({ db, store });
  assert.deepEqual(result, { deleted: 8, failures: [] });
  assert.deepEqual([...new Set([...store.files.keys()].map((p) => p.split('/')[1]))], ['1']);
  assert.deepEqual(await purgeOrphanFolders({ db, store }), { deleted: 0, failures: [] });
});
