// 신분증 사진·서명의 정리 (서버 전용. 매일 03:00 의 개인정보 파기 purgeExpiredPersonalData 가 부름. DB 와 Storage 는 인자로 받음)
// 규칙(몇 일째인지, 무엇을 가리는지)은 retention.js 의 순수 함수에 있고, 여기는 파일을 먼저 지우고 DB 를 바꾸는 순서를 정함:
//   파일을 못 지우면 DB 를 그대로 둠 → 다음 날 다시 시도 (여러 번 해도 결과가 같음)
import { checkinFolder } from '../idDocStorage.js';
import {
  PHOTO_RETENTION_DAYS, addDays, baseName, jstDateString, maskGuests, namesToRemove, orphanFolderIds, selectPhotoPurgeTargets, stripPhotos
} from './retention.js';

const ID_CHUNK = 500;

async function removeFolderFiles(store, checkinId, keepName) {
  const names = namesToRemove(await store.listFiles(checkinId), keepName);
  await store.remove(names.map((name) => `${checkinFolder(checkinId)}/${name}`));
  return names.length;
}

/**
 * 예약을 파기(마스킹 5년·삭제)하기 전에 부름: 그 예약 체크인의 사진·서명을 모두 지우고, 문자는 가림
 * 파일을 못 지우면 throw → 호출한 쪽이 그 예약의 파기를 미룸
 * @param {boolean} keepRow true 면 체크인 행을 남기고 이름·번호를 가림 (마스킹). false 면 행이 예약과 함께 사라짐 (삭제)
 * @returns {Promise<number>} 지운 파일 수
 */
export async function purgeCheckinForBooking({ db, store, bookingId, keepRow }) {
  const checkin = await db.bookingCheckin.findUnique({ where: { bookingId } });
  if (!checkin) return 0;
  const removed = await removeFolderFiles(store, checkin.id, null);
  if (keepRow) {
    await db.bookingCheckin.update({
      where: { id: checkin.id },
      data: { guestsJson: maskGuests(checkin.guestsJson), signaturePath: null }
    });
  }
  return removed;
}

/**
 * 종료 30일이 지난 체크인의 사진을 지우고 guestsJson 에서 사진 ID 를 뺌 (서명은 5년까지 남김)
 * @returns {Promise<{deleted: number, failures: string[]}>}
 */
export async function purgeExpiredPhotos({ db, store, now = new Date() }) {
  const todayJst = jstDateString(now);
  const checkins = await db.bookingCheckin.findMany({
    where: { booking: { endDate: { lte: addDays(todayJst, -PHOTO_RETENTION_DAYS) } } },
    select: { id: true, guestsJson: true, signaturePath: true, booking: { select: { endDate: true } } }
  });
  let deleted = 0;
  const failures = [];
  for (const checkin of selectPhotoPurgeTargets(checkins, todayJst)) {
    try {
      deleted += await removeFolderFiles(store, checkin.id, baseName(checkin.signaturePath));
      await db.bookingCheckin.update({ where: { id: checkin.id }, data: { guestsJson: stripPhotos(checkin.guestsJson) } });
    } catch (error) {
      failures.push(`체크인 ${checkin.id}: ${error.message}`);
    }
  }
  return { deleted, failures };
}

/**
 * 체크인 행이 없는 폴더(예약을 지워 행이 함께 사라진 것)의 파일을 지움
 * 예약을 지우는 길(관리 화면의 삭제·삭제 방식 파기·백업 복원)이 여럿이라, 한 곳에서 매일 맞춰 봄
 * @returns {Promise<{deleted: number, failures: string[]}>}
 */
export async function purgeOrphanFolders({ db, store }) {
  const folderIds = await store.listCheckinIds();
  const existing = [];
  for (let i = 0; i < folderIds.length; i += ID_CHUNK) {
    const rows = await db.bookingCheckin.findMany({ where: { id: { in: folderIds.slice(i, i + ID_CHUNK) } }, select: { id: true } });
    existing.push(...rows.map((row) => row.id));
  }
  let deleted = 0;
  const failures = [];
  for (const id of orphanFolderIds(folderIds, existing)) {
    try {
      deleted += await removeFolderFiles(store, id, null);
    } catch (error) {
      failures.push(`폴더 ${id}: ${error.message}`);
    }
  }
  return { deleted, failures };
}
