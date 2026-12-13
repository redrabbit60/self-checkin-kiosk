// 키오스크 계정당 예약 찾기·본인 확인의 실패 횟수 제한 (순수 함수: 서버·테스트 공용)
// 10분 안에 5번 실패하면, 마지막 실패에서 10분 동안 잠금. 잠긴 동안의 요청은 기록하지 않아 잠금이 늘어나지 않음.

export const ATTEMPT_LIMIT = 5;
export const ATTEMPT_WINDOW_MS = 10 * 60 * 1000;
export const LOCK_MS = 10 * 60 * 1000;

/**
 * @param {Array<{createdAt: Date, success: boolean}>} attempts 이 키오스크 계정의 시도 기록
 * @param {Date} now
 * @returns {{locked: boolean, retryAfterMs: number, remaining: number}}
 */
export function evaluateLock(attempts, now) {
  const since = now.getTime() - ATTEMPT_WINDOW_MS;
  const failures = attempts
    .filter((a) => !a.success && a.createdAt.getTime() > since)
    .map((a) => a.createdAt.getTime());
  if (failures.length >= ATTEMPT_LIMIT) {
    const retryAfterMs = Math.max(...failures) + LOCK_MS - now.getTime();
    return { locked: true, retryAfterMs, remaining: 0 };
  }
  return { locked: false, retryAfterMs: 0, remaining: ATTEMPT_LIMIT - failures.length };
}
