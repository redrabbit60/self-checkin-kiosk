// 키오스크 API 가 쓰는 DB 처리 (서버 전용). 규칙은 lookup.js·attempts.js·review.js·steps.js 의 순수 함수에 있음
import { db } from '../db.js';
import { ATTEMPT_WINDOW_MS, evaluateLock } from './attempts.js';
import { LOOKUP_STATUSES, findCandidates, lookupDates, matchSurname, nameKindOf } from './lookup.js';
import { buildReview } from './review.js';
import { deriveStep } from './steps.js';
import { verifyCheckinToken } from './token.js';

const ATTEMPT_RETENTION_MS = 24 * 60 * 60 * 1000;

/** 이 키오스크 계정이 지금 잠겨 있는지. 하루 지난 시도 기록은 여기서 지움 */
export async function getLockState(userId, now = new Date()) {
  await db.kioskLookupAttempt.deleteMany({ where: { createdAt: { lt: new Date(now.getTime() - ATTEMPT_RETENTION_MS) } } });
  const attempts = await db.kioskLookupAttempt.findMany({
    where: { userId, createdAt: { gt: new Date(now.getTime() - ATTEMPT_WINDOW_MS) } },
    select: { createdAt: true, success: true }
  });
  return evaluateLock(attempts, now);
}

export async function recordAttempt(userId, success, now = new Date()) {
  await db.kioskLookupAttempt.create({ data: { userId, success, createdAt: now } });
}

// 시작이 오늘·내일인 예약만 DB 에서 가져오고, 전화번호는 표기(+82·하이픈)가 달라도 같게 비교해야 하므로 여기서 거름
async function candidatesForPhone(phone, now) {
  const { today, tomorrow } = lookupDates(now);
  const bookings = await db.booking.findMany({
    where: { status: { in: LOOKUP_STATUSES }, startDate: { in: [today, tomorrow] } },
    select: { id: true, phone: true, site: true, passportName: true, nameKana: true, status: true, startDate: true, startTime: true, checkin: { select: { completedAt: true } } }
  });
  return findCandidates(bookings, { phone, now });
}

/** 전화번호로 찾은 후보 수와, 다음 화면에서 물을 성의 글자(맨 앞 예약 기준). 예약 정보는 돌려주지 않음 */
export async function lookupByPhone(phone, now = new Date()) {
  const candidates = await candidatesForPhone(phone, now);
  return { count: candidates.length, nameKind: candidates.length > 0 ? nameKindOf(candidates[0]) : null };
}

/** 전화번호 + 성으로 본인 예약을 하나 정함. 없으면 null */
export async function findOwnBooking(phone, surname, now = new Date()) {
  const [match] = matchSurname(await candidatesForPhone(phone, now), surname);
  return match ? match.id : null;
}

/**
 * 예약당 체크인 1행 (이미 있으면 그대로 돌려줌. startedAt 은 처음 한 번만 정해짐)
 * 끝나지 않은 체크인은 고객이 새로 고른 언어로 바꿈
 */
export async function startCheckin(bookingId, language) {
  const existing = await db.bookingCheckin.findUnique({ where: { bookingId } });
  if (existing) {
    if (existing.completedAt || existing.language === language) return existing;
    return db.bookingCheckin.update({ where: { id: existing.id }, data: { language } });
  }
  try {
    return await db.bookingCheckin.create({ data: { bookingId, language } });
  } catch (error) {
    // 같은 예약을 동시에 처음 열면 한쪽이 유일 제약으로 실패함: 이미 만들어진 행을 읽음
    if (error?.code !== 'P2002') throw error;
    return db.bookingCheckin.findUniqueOrThrow({ where: { bookingId } });
  }
}

/** 체크인의 화면용 값 { step, review } */
export async function loadCheckinView(checkinId) {
  const checkin = await db.bookingCheckin.findUnique({ where: { id: checkinId }, include: { booking: true } });
  if (!checkin) return null;
  const [space, optionsMaster] = await Promise.all([
    db.space.findUnique({ where: { id: checkin.booking.spaceId } }),
    db.bookingOption.findMany({ select: { key: true, nameKr: true, nameJp: true } })
  ]);
  return {
    step: deriveStep(checkin),
    language: checkin.language,
    review: buildReview({ booking: checkin.booking, space, optionsMaster, lang: checkin.language })
  };
}

/**
 * 토큰이 가리키는 체크인 (결제가 끝났거나 완료된 체크인은 더 고칠 수 없음)
 * @returns {Promise<{checkin: object} | {error: string, status: number}>}
 */
export async function loadOpenCheckin({ token, userId, secret, now = new Date() }) {
  const verified = verifyCheckinToken(token, { userId, now, secret });
  if (!verified) return { error: 'invalid_token', status: 401 };
  const checkin = await db.bookingCheckin.findUnique({ where: { id: verified.checkinId } });
  if (!checkin) return { error: 'not_found', status: 404 };
  if (checkin.paidAt || checkin.completedAt) return { error: 'already_completed', status: 409 };
  return { checkin };
}
