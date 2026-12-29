// 이용하는 사람 목록의 검사와 저장 모양 (순수 함수: 서버·화면·테스트 공용)
//   guestsJson 의 요소: { name, kind, idNumber: null, photos: { [slot]: 사진 ID } }
//   - idNumber 는 고객이 넣지 않음 (직원이 확인해서 넣음)
//   - 사진 ID 는 저장된 파일 이름 `${slot}-${이용자 순번}-${16자리 16진수}.${확장자}` (폴더는 체크인마다 따로라 이름만 오감)
import { KATAKANA_NAME_REGEX, normalizeKana } from '../customerValidation.js';
import { isKind, isSlot, requiredSlots } from './docKinds.js';

export const MAX_GUESTS = 4;
export const MAX_NAME_LENGTH = 60;

const LATIN_NAME_RE = /^[A-Z][A-Z '-]*$/;
const PHOTO_ID_RE = /^([a-z_]+)-(\d)-[0-9a-f]{16}\.(?:jpg|png|webp)$/;

/** 이름: 앞뒤 공백을 지우고, 연속 공백을 하나로, 영문은 대문자로, 히라가나는 가타카나로 */
export function normalizeName(raw) {
  return normalizeKana(raw).toUpperCase();
}

/** 영문 이름(여권과 같게) 또는 가타카나 이름(일본 사이트로 예약한 고객) */
export function isValidName(name) {
  return name.length > 0 && name.length <= MAX_NAME_LENGTH && (LATIN_NAME_RE.test(name) || KATAKANA_NAME_REGEX.test(name));
}

/** 사진 ID 가 가리키는 자리 (모양이 맞지 않거나 모르는 자리면 null) */
export function photoIdSlot(photoId) {
  const match = typeof photoId === 'string' ? PHOTO_ID_RE.exec(photoId) : null;
  return match && isSlot(match[1]) ? match[1] : null;
}

/**
 * 고객이 보낸 이용자 목록을 검사해 저장할 모양으로 만듦
 * @param {unknown} input [{ name, kind, photos: { [slot]: 사진 ID } }]
 * @param {Set<string>} ownedPhotoIds 이 체크인의 폴더에 실제로 있는 파일 이름
 * @returns {{ok: true, guests: object[], photoIds: string[]} | {ok: false, error: string}}
 */
export function validateGuests(input, ownedPhotoIds) {
  if (!Array.isArray(input) || input.length === 0) return { ok: false, error: 'no_guests' };
  if (input.length > MAX_GUESTS) return { ok: false, error: 'too_many_guests' };

  const guests = [];
  const used = new Set();
  for (const raw of input) {
    const name = normalizeName(raw?.name);
    if (!isValidName(name)) return { ok: false, error: 'bad_name' };
    if (!isKind(raw?.kind)) return { ok: false, error: 'bad_kind' };

    const given = raw.photos && typeof raw.photos === 'object' && !Array.isArray(raw.photos) ? raw.photos : {};
    const slots = requiredSlots(raw.kind);
    if (Object.keys(given).some((slot) => !slots.includes(slot))) return { ok: false, error: 'unexpected_slot' };

    const photos = {};
    for (const slot of slots) {
      const id = given[slot];
      if (typeof id !== 'string' || id === '') return { ok: false, error: 'missing_photo' };
      if (photoIdSlot(id) !== slot || !ownedPhotoIds.has(id)) return { ok: false, error: 'foreign_photo' };
      if (used.has(id)) return { ok: false, error: 'duplicate_photo' };
      used.add(id);
      photos[slot] = id;
    }
    guests.push({ name, kind: raw.kind, idNumber: null, photos });
  }
  return { ok: true, guests, photoIds: [...used] };
}

/**
 * 고객이 목록을 다시 보냈을 때, 이름·서류 종류가 그대로인 사람의 신분증 번호(직원이 넣은 값)를 이어 받음
 * 같은 이름·종류가 둘 이상이면 앞에서부터 하나씩 짝지음
 * @param {object[]} guests validateGuests 가 만든 목록
 * @param {object[]} previous 지금 저장된 목록
 */
export function carryOverIdNumbers(guests, previous) {
  const pool = previous.filter((d) => d && typeof d.idNumber === 'string' && d.idNumber !== '');
  return guests.map((guest) => {
    const index = pool.findIndex((d) => d.name === guest.name && d.kind === guest.kind);
    if (index < 0) return guest;
    const [match] = pool.splice(index, 1);
    return { ...guest, idNumber: match.idNumber };
  });
}

/** 직원이 넣은 신분증 번호를 이용자 순서대로 덮어씀 (null 이면 지움) */
export function withIdNumbers(guests, numbers) {
  return guests.map((guest, index) => ({ ...guest, idNumber: numbers[index] ?? null }));
}

/** 이용자가 1명 이상이고 모두 신분증 번호가 있는지 */
export function allIdNumbersEntered(guests) {
  return guests.length > 0 && guests.every((d) => typeof d?.idNumber === 'string' && d.idNumber !== '');
}
