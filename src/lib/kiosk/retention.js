// 신분증 사진·서명의 보관 기간 규칙 (순수 함수: 서버·테스트 공용. 시각은 인자로 받음)
//   - 사진: 종료일(JST)로부터 30일이 지나면 지움. 이름·번호(문자)는 남김
//   - 문자와 서명: 예약 개인정보와 같이 종료일 5년 뒤(예약을 마스킹할 때) 가림·지움
import { parseGuests } from './steps.js';

export const PHOTO_RETENTION_DAYS = 30;
// 아직 이용자를 안 적은 체크인(올리다 만 사진이 있을 수 있음)은 사진 기한이 지난 뒤 이 기간 동안만 폴더를 살펴봄 (매일 영원히 보지 않도록)
export const EMPTY_CHECKIN_LOOKBACK_DAYS = 90;
export const MASKED = '***';

/** 일본 시간(JST)의 날짜 YYYY-MM-DD */
export function jstDateString(now) {
  return new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** YYYY-MM-DD 에 일수를 더한 날짜 (음수면 뺌) */
export function addDays(dateString, days) {
  const date = new Date(`${dateString}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** 종료일(endDate)로부터 30일째(JST)부터 지울 때가 됨. 29일째까지는 아직 */
export function isPhotoPurgeDue(endDate, todayJst) {
  return todayJst >= addDays(endDate, PHOTO_RETENTION_DAYS);
}

export function hasPhotos(guestsJson) {
  return parseGuests(guestsJson).some((d) => d?.photos && Object.keys(d.photos).length > 0);
}

/**
 * 사진을 지울 체크인
 * - 사진 ID 가 남아 있는 것
 * - 이용자를 아직 안 적은 것(올리다 만 사진용). 기한이 지난 지 90일까지만
 * @param {{id: number, guestsJson: string, booking: {endDate: string}}[]} checkins
 */
export function selectPhotoPurgeTargets(checkins, todayJst) {
  return checkins.filter((checkin) => {
    const endDate = checkin.booking?.endDate;
    if (!endDate || !isPhotoPurgeDue(endDate, todayJst)) return false;
    if (hasPhotos(checkin.guestsJson)) return true;
    return parseGuests(checkin.guestsJson).length === 0 && todayJst <= addDays(endDate, PHOTO_RETENTION_DAYS + EMPTY_CHECKIN_LOOKBACK_DAYS);
  });
}

/** 사진 ID 를 뺀 guestsJson (이름·종류·번호는 그대로). 다시 해도 같은 결과 */
export function stripPhotos(guestsJson) {
  return JSON.stringify(parseGuests(guestsJson).map((d) => ({ ...d, photos: {} })));
}

/** 5년이 지나 가린 guestsJson: 이름·번호를 '***' 로, 사진 ID 는 비움. 번호가 아직 없으면 없는 채로. 다시 해도 같은 결과 */
export function maskGuests(guestsJson) {
  return JSON.stringify(parseGuests(guestsJson).map((d) => ({
    ...d,
    name: MASKED,
    idNumber: d?.idNumber ? MASKED : null,
    photos: {}
  })));
}

/** 폴더의 파일 중 지울 이름: keepName(남길 서명 파일 이름)만 빼고 모두 */
export function namesToRemove(listedNames, keepName = null) {
  return listedNames.filter((name) => name !== keepName);
}

/** Storage 의 체크인 폴더 ID 중 DB 에 행이 없는 것 (예약을 지워 행이 사라진 폴더) */
export function orphanFolderIds(folderIds, existingIds) {
  const existing = new Set(existingIds);
  return folderIds.filter((id) => !existing.has(id));
}

/** 저장 경로 `checkins/12/sig.png` 의 파일 이름 */
export function baseName(path) {
  return typeof path === 'string' ? path.slice(path.lastIndexOf('/') + 1) : null;
}
