// 키오스크의 예약 찾기·본인 확인 규칙 (순수 함수: 서버·테스트 공용. 시각은 now 로 받음)
import { normalizeKana, normalizePhoneForCompare } from '../customerValidation.js';

// 키오스크로 찾을 수 있는 예약 상태. 시작 시각이 지나면 autoUpdateBookingStatuses 가 '이용중'으로 바꾸므로, 늦게 온 손님도 찾도록 '이용중'도 넣음
export const LOOKUP_STATUSES = ['예약완료', '이용중'];
export const MIN_PHONE_DIGITS = 8;
// 후리가나를 성과 이름 사이에 띄어 쓰지 않은 예약은 앞부분으로 맞춰 보는데, 그때 필요한 글자 수
const MIN_KANA_PREFIX = 2;
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function jstDate(ms) {
  return new Date(ms + JST_OFFSET_MS).toISOString().slice(0, 10);
}

/**
 * 찾을 수 있는 시작일: 일본 시간(JST) 기준의 오늘과 내일
 * @param {Date} now
 * @returns {{today: string, tomorrow: string}} YYYY-MM-DD
 */
export function lookupDates(now) {
  const ms = now.getTime();
  return { today: jstDate(ms), tomorrow: jstDate(ms + DAY_MS) };
}

/** 전화번호로 찾을 수 있는 입력인지 (숫자가 너무 적으면 어떤 예약과도 맞추지 않음) */
export function isUsablePhone(phone) {
  return normalizePhoneForCompare(phone).length >= MIN_PHONE_DIGITS;
}

/**
 * 후보 예약: 전화번호가 같고, 상태가 '예약완료'·'이용중', 시작일이 오늘 또는 내일
 * 시작 일시순으로 돌려줌
 * @param {Array<{phone: string, status: string, startDate: string, startTime?: string}>} bookings
 * @param {{phone: string, now: Date}} input
 */
export function findCandidates(bookings, { phone, now }) {
  if (!isUsablePhone(phone)) return [];
  const wanted = normalizePhoneForCompare(phone);
  const { today, tomorrow } = lookupDates(now);
  return bookings
    .filter((b) => LOOKUP_STATUSES.includes(b.status)
      && (b.startDate === today || b.startDate === tomorrow)
      && normalizePhoneForCompare(b.phone) === wanted)
    .sort((a, b) => `${a.startDate} ${a.startTime || ''}`.localeCompare(`${b.startDate} ${b.startTime || ''}`));
}

// 대문자·앞뒤 공백 정리·연속 공백 하나로 (전각 영문은 반각으로)
function normalizeLatin(value) {
  return String(value ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ').toUpperCase();
}

/** 여권 영문명(passportName)의 첫 단어 = 성 */
export function passportSurname(passportName) {
  return normalizeLatin(passportName).split(' ')[0] || '';
}

/**
 * 본인 확인에 쓰는 성의 글자. 일본 사이트의 예약은 여권 영문명을 받지 않고 후리가나를 받음
 * @returns {'latin' | 'kana'}
 */
export function nameKindOf(booking) {
  return booking.site === 'jp' && booking.nameKana ? 'kana' : 'latin';
}

function isSurnameOf(booking, surname) {
  if (nameKindOf(booking) === 'latin') {
    const wanted = normalizeLatin(surname);
    return wanted !== '' && passportSurname(booking.passportName) === wanted;
  }
  const wanted = normalizeKana(surname);
  const [bookedSurname, givenName] = normalizeKana(booking.nameKana).split(' ');
  if (givenName) return bookedSurname === wanted;
  return wanted.length >= MIN_KANA_PREFIX && bookedSurname.startsWith(wanted);
}

/**
 * 입력한 성과 맞는 후보. 여러 건이면 성이 맞는 건만 남김 (같은 성이 여러 건이면 시작이 빠른 예약이 앞)
 * 성이 비어 있으면 어느 것과도 맞추지 않음
 */
export function matchSurname(candidates, surname) {
  return candidates.filter((b) => isSurnameOf(b, surname));
}
