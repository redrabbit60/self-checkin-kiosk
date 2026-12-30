/**
 * 인메모리 슬라이딩 윈도우 기반 API 요청 속도 제한기 (Rate Limiter)
 * - 외부 의존성(Redis 등) 없이 메모리 기반으로 고속 동작
 * - 만료된 키는 주기적으로 자동 정리(Garbage Collection)되어 메모리 누수 방지
 */

// 전역 Rate Limit 저장소
const rateLimitStore = new Map();

// 5분마다 만료된 오래된 레코드 정리
if (!global.__rateLimiterGcInterval) {
  global.__rateLimiterGcInterval = setInterval(() => {
    const now = Date.now();
    for (const [key, record] of rateLimitStore.entries()) {
      if (record.resetAt <= now) {
        rateLimitStore.delete(key);
      }
    }
  }, 5 * 60 * 1000);
  if (typeof global.__rateLimiterGcInterval.unref === 'function') {
    global.__rateLimiterGcInterval.unref();
  }
}

/**
 * 클라이언트 IP 주소 안전 추출
 */
export function getClientIp(request) {
  if (!request) return '127.0.0.1';
  
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    // 쉼표로 구분된 IP 중 첫 번째(실제 클라이언트) IP 추출
    return forwarded.split(',')[0].trim().replace('::ffff:', '');
  }
  
  const realIp = request.headers.get('x-real-ip');
  if (realIp) {
    return realIp.trim().replace('::ffff:', '');
  }
  
  return '127.0.0.1';
}

/**
 * 요청 한도 검사
 * @param {Object} options
 * @param {string} options.key - 고유 식별 키 (예: `login:${ip}:${username}`, `lookup:${ip}`)
 * @param {number} options.limit - 윈도우 내 최대 허용 요청 수
 * @param {number} options.windowMs - 타임 윈도우 (밀리초, 기본: 60초)
 * @returns {{ allowed: boolean, remaining: number, resetInMs: number }}
 */
export function checkRateLimit({ key, limit = 10, windowMs = 60 * 1000 }) {
  const now = Date.now();
  let record = rateLimitStore.get(key);

  if (!record || record.resetAt <= now) {
    // 신규 윈도우 생성
    record = {
      count: 1,
      resetAt: now + windowMs
    };
    rateLimitStore.set(key, record);
    return {
      allowed: true,
      remaining: limit - 1,
      resetInMs: windowMs
    };
  }

  // 기존 윈도우 내 카운트 증가
  record.count += 1;
  const resetInMs = Math.max(0, record.resetAt - now);

  if (record.count > limit) {
    return {
      allowed: false,
      remaining: 0,
      resetInMs
    };
  }

  return {
    allowed: true,
    remaining: limit - record.count,
    resetInMs
  };
}

/**
 * 특정 키의 Rate Limit 즉시 리셋 (예: 로그인 성공 시)
 */
export function resetRateLimit(key) {
  rateLimitStore.delete(key);
}
