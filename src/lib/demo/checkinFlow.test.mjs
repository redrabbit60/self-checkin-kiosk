// 견본 DB·저장소 위에서 예약 찾기부터 완료까지, 그리고 30일 뒤의 사진 정리까지 이어 봄
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createIdDocStore } from '../idDocStorage.js';
import { submitAgreement, submitIdCards, uploadPhoto } from '../kiosk/idCardsFlow.js';
import { purgeExpiredPhotos } from '../kiosk/idDocPurge.js';
import { findOwnBooking, loadCheckinView, loadOpenCheckin, lookupByPhone, startCheckin } from '../kiosk/service.js';
import { createCheckinToken } from '../kiosk/token.js';
import { db } from '../db.js';
import { createMemoryStorage } from './memoryStorage.js';

const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 1]);
const SIGNATURE = `data:image/png;base64,${Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]).toString('base64')}`;
const secret = 'test-secret';

test('예약 찾기 → 본인 확인 → 신분증 → 서명 → 완료 → 30일 뒤 사진만 삭제', async () => {
  const store = createIdDocStore(createMemoryStorage());
  assert.deepEqual(await lookupByPhone('+81 90-1234-5678'), { count: 1, nameKind: 'kana' });
  assert.equal(await findOwnBooking('09012345678', 'スズキ'), null);
  const bookingId = await findOwnBooking('09012345678', 'やまだ');

  const { id } = await startCheckin(bookingId, 'ja');
  assert.equal((await startCheckin(bookingId, 'ja')).id, id, '다시 시작해도 같은 체크인');
  const token = createCheckinToken({ checkinId: id, userId: 1, now: new Date(), secret });
  const open = async () => (await loadOpenCheckin({ token, userId: 1, secret })).checkin;
  assert.equal((await loadCheckinView(id)).review.spaceName, '会議室 B');

  const { photoId } = await uploadPhoto({ store, checkin: await open(), slot: 'jp_id_card', guestIndex: 0, bytes: JPEG });
  const guests = [{ name: 'ヤマダ タロウ', kind: 'jp', photos: { jp_id_card: photoId } }];
  assert.deepEqual(await submitIdCards({ db, store, checkin: await open(), guests }), { ok: true });
  assert.deepEqual(await submitAgreement({ db, store, checkin: await open(), accepted: true, signature: SIGNATURE }), { ok: true });
  assert.equal((await loadCheckinView(id)).step, 'payment');

  await db.bookingCheckin.update({ where: { id }, data: { paidAt: new Date(), completedAt: new Date() } });
  assert.equal((await loadCheckinView(id)).step, 'done');
  assert.equal((await loadOpenCheckin({ token, userId: 1, secret })).error, 'already_completed');

  assert.equal((await purgeExpiredPhotos({ db, store })).deleted, 0);
  const later = new Date(Date.now() + 32 * 24 * 60 * 60 * 1000);
  assert.deepEqual(await purgeExpiredPhotos({ db, store, now: later }), { deleted: 1, failures: [] });
  assert.equal((await store.listFiles(id)).length, 1, '서명은 남음');
});
