// 신분증 화면의 입력 상태와 그 변경 (순수 함수: 화면·테스트 공용. React 와 서버를 모름)
//   guest: { key, name, kind, photos: { [slot]: { nonce, previewUrl, photoId, status } } }
//   photo.status: 'uploading' | 'ok' | 'error'. previewUrl 은 기기 안에서 만든 미리보기 주소 (서버에서 다시 받지 않음)
import { isKind, requiredSlots } from './docKinds.js';
import { MAX_GUESTS, isValidName, normalizeName } from './guests.js';

export const newGuest = (key) => ({ key, name: '', kind: null, photos: {} });

export const INITIAL_GUESTS = [newGuest('1')];

function nextKey(guests) {
  return String(1 + Math.max(0, ...guests.map((d) => Number(d.key) || 0)));
}

function patch(guests, key, change) {
  return guests.map((d) => (d.key === key ? { ...d, ...change(d) } : d));
}

/**
 * change:
 *  { type: 'add' } | { type: 'remove', key } | { type: 'name', key, value } | { type: 'kind', key, kind }
 *  { type: 'photoStart', key, slot, nonce, previewUrl }   ← 촬영한 사진을 올리기 시작
 *  { type: 'photoDone', key, slot, nonce, photoId }        ← photoId 가 null 이면 실패. 그 사이에 다시 찍었으면(nonce 가 다르면) 무시
 *  { type: 'photoClear', key, slot }
 */
export function updateGuests(guests, change) {
  switch (change.type) {
    case 'add':
      return guests.length >= MAX_GUESTS ? guests : [...guests, newGuest(nextKey(guests))];
    case 'remove':
      return guests.length <= 1 ? guests : guests.filter((d) => d.key !== change.key);
    case 'name':
      return patch(guests, change.key, () => ({ name: change.value }));
    // 종류를 바꾸면 필요한 사진이 달라지므로 찍은 사진을 모두 비움
    case 'kind':
      return patch(guests, change.key, (d) => (d.kind === change.kind ? {} : { kind: change.kind, photos: {} }));
    case 'photoStart':
      return patch(guests, change.key, (d) => ({
        photos: { ...d.photos, [change.slot]: { nonce: change.nonce, previewUrl: change.previewUrl, photoId: null, status: 'uploading' } }
      }));
    case 'photoDone':
      return patch(guests, change.key, (d) => {
        const current = d.photos[change.slot];
        if (!current || current.nonce !== change.nonce) return {};
        const done = change.photoId ? { ...current, photoId: change.photoId, status: 'ok' } : { ...current, status: 'error' };
        return { photos: { ...d.photos, [change.slot]: done } };
      });
    case 'photoClear':
      return patch(guests, change.key, (d) => {
        const { [change.slot]: _removed, ...rest } = d.photos;
        return { photos: rest };
      });
    default:
      return guests;
  }
}

/** 아직 남은 항목: 'name' | 'kind' | 사진 자리(slot). 비어 있으면 다 넣은 것 */
export function missingFields(guest) {
  const missing = isValidName(normalizeName(guest.name)) ? [] : ['name'];
  if (!isKind(guest.kind)) return [...missing, 'kind'];
  return [...missing, ...requiredSlots(guest.kind).filter((slot) => guest.photos[slot]?.status !== 'ok')];
}

export const isGuestReady = (guest) => missingFields(guest).length === 0;

export const isUploading = (guests) => guests.some((d) => Object.values(d.photos).some((p) => p.status === 'uploading'));

export const canSubmitGuests = (guests) => guests.length > 0 && guests.every(isGuestReady) && !isUploading(guests);

/** 서버로 보낼 모양 (미리보기 주소는 보내지 않음) */
export function buildSubmission(guests) {
  return guests.map((d) => ({
    name: normalizeName(d.name),
    kind: d.kind,
    photos: Object.fromEntries(requiredSlots(d.kind).map((slot) => [slot, d.photos[slot].photoId]))
  }));
}

/** 정리할 때 해제해야 하는 미리보기 주소들 */
export const previewUrlsOf = (guests) => guests.flatMap((d) => Object.values(d.photos).map((p) => p.previewUrl).filter(Boolean));
