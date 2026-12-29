// 신분증 사진·이용자 목록·약관 동의의 처리 (서버 전용. DB 와 Storage 는 인자로 받아 테스트에서 대역을 넣음)
// 규칙은 guests.js·uploadRules.js·retention.js 의 순수 함수에 있고, 여기는 순서를 정함:
//   파일을 먼저 올리고 → DB 에 적고 → 안 쓰는 파일을 지움 (중간에 멈춰도 남는 것은 안 쓰는 파일뿐이고, 30일 정리에서 지워짐)
import { checkinFolder, newPhotoName, newSignatureName } from '../idDocStorage.js';
import { isSlot } from './docKinds.js';
import { MAX_GUESTS, carryOverIdNumbers, validateGuests } from './guests.js';
import { baseName } from './retention.js';
import { parseGuests } from './steps.js';
import { termsFor } from './terms.js';
import { MAX_FILES_PER_CHECKIN, MAX_PHOTO_BYTES, parsePngDataUrl, sniffImageType } from './uploadRules.js';

const fail = (error, status) => ({ ok: false, error, status });
const alreadyCompleted = () => fail('already_completed', 409);
const isCompleted = (checkin) => Boolean(checkin.paidAt || checkin.completedAt);
// 결제를 받은 체크인은 고객이 더 고칠 수 없음. 직원이 결제를 받는 순간과 겹쳐도 덮어쓰지 않도록 쓰는 쪽의 조건에도 넣음
const OPEN = { paidAt: null, completedAt: null };

/** 사진 1장을 체크인 폴더에 저장. 돌려주는 photoId 는 파일 이름 */
export async function uploadPhoto({ store, checkin, slot, guestIndex, bytes }) {
  if (!isSlot(slot)) return fail('bad_slot', 400);
  if (!Number.isInteger(guestIndex) || guestIndex < 0 || guestIndex >= MAX_GUESTS) return fail('bad_guest', 400);
  if (bytes.length === 0) return fail('empty_file', 400);
  if (bytes.length > MAX_PHOTO_BYTES) return fail('file_too_large', 413);
  const type = sniffImageType(bytes);
  if (!type) return fail('bad_file_type', 415);

  const existing = await store.listFiles(checkin.id);
  if (existing.length >= MAX_FILES_PER_CHECKIN) return fail('too_many_files', 429);

  const photoId = newPhotoName(slot, guestIndex, type.ext);
  await store.upload(`${checkinFolder(checkin.id)}/${photoId}`, bytes, type.contentType);
  return { ok: true, photoId };
}

/**
 * 이용자 목록을 저장 (다시 보내도 같은 결과)
 * - 이용자가 바뀌면 전에 받은 동의·서명은 무효이므로 지움 (다시 서명해야 함)
 * - 목록에 없는 사진은 지움
 * - 이름·서류 종류가 그대로인 사람의 신분증 번호(직원이 넣은 값)는 이어 받음
 * - 결제를 받은 뒤에는 거절 (409 already_completed)
 */
export async function submitIdCards({ db, store, checkin, guests }) {
  if (isCompleted(checkin)) return alreadyCompleted();
  const files = await store.listFiles(checkin.id);
  const result = validateGuests(guests, new Set(files));
  if (!result.ok) return fail(result.error, 400);

  const hadAgreement = Boolean(checkin.agreedAt || checkin.signaturePath);
  const saved = carryOverIdNumbers(result.guests, parseGuests(checkin.guestsJson));
  const { count } = await db.bookingCheckin.updateMany({
    where: { id: checkin.id, ...OPEN },
    data: {
      guestsJson: JSON.stringify(saved),
      ...(hadAgreement ? { agreedAt: null, termsVersion: null, signaturePath: null } : {})
    }
  });
  if (count === 0) return alreadyCompleted();

  const keep = new Set(result.photoIds);
  const signatureName = baseName(checkin.signaturePath);
  if (!hadAgreement && signatureName) keep.add(signatureName);
  const unused = files.filter((name) => !keep.has(name)).map((name) => `${checkinFolder(checkin.id)}/${name}`);
  await store.remove(unused).catch((error) => console.error('[kiosk] 안 쓰는 사진을 지우지 못했습니다:', error.message));
  return { ok: true };
}

/** 약관에 동의하고 서명을 저장 (다시 서명하면 전의 서명 파일은 지움) */
export async function submitAgreement({ db, store, checkin, accepted, signature, now = new Date() }) {
  if (isCompleted(checkin)) return alreadyCompleted();
  if (parseGuests(checkin.guestsJson).length === 0) return fail('guests_required', 409);
  if (accepted !== true) return fail('not_accepted', 400);
  const png = parsePngDataUrl(signature);
  if (!png) return fail('bad_signature', 400);

  const path = `${checkinFolder(checkin.id)}/${newSignatureName()}`;
  await store.upload(path, png, 'image/png');
  const { count } = await db.bookingCheckin.updateMany({
    where: { id: checkin.id, ...OPEN },
    data: { agreedAt: now, termsVersion: termsFor(checkin.language).version, signaturePath: path }
  });
  if (count === 0) {
    await store.remove([path]).catch((error) => console.error('[kiosk] 쓰지 않은 서명을 지우지 못했습니다:', error.message));
    return alreadyCompleted();
  }
  if (checkin.signaturePath && checkin.signaturePath !== path) {
    await store.remove([checkin.signaturePath]).catch((error) => console.error('[kiosk] 전의 서명을 지우지 못했습니다:', error.message));
  }
  return { ok: true };
}
