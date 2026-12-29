// 기다리는 동안의 키오스크 동작 규칙 (순수 함수: 화면·테스트 공용)

// 이 시간 동안 만지지 않으면 계속할지 묻고, 그래도 만지지 않으면 입력을 모두 지우고 처음 화면으로
export const IDLE_MS = 2 * 60 * 1000;
export const IDLE_WARNING_MS = 20 * 1000;
// 약관(PDF)을 만지는 것은 화면에 전해지지 않아, 읽는 동안에는 더 오래 기다림
export const TERMS_IDLE_MS = 5 * 60 * 1000;

// 결제 대기 화면이 서버에 묻는 간격
export const POLL_INTERVAL_MS = 5 * 1000;
// 완료 화면에서 처음 화면으로 돌아가기까지
export const DONE_RESET_MS = 60 * 1000;

export function idleLimitOf(state) {
  return state.readingTerms ? TERMS_IDLE_MS : IDLE_MS;
}

/**
 * 오래 만지지 않아도 처음으로 돌아가지 않는 상태
 * 결제 대기 중에는 손님이 직원을 기다리므로 화면을 지우지 않음. 토큰이 끊긴 뒤에는 풀림 (직원이 이어서 처리하므로 다음 손님에게 보이지 않게 지움)
 */
export function isIdleExempt(state) {
  return state.step === 'payment' && !state.waitExpired;
}

/** 다시 눌러도 이어 갈 수 없는 응답인지 (토큰 만료, 체크인 없음, 이미 끝난 체크인): 직원에게 문의하게 함 */
export function isCheckinClosed({ status, data }) {
  return (status === 401 && data?.error === 'invalid_token') || status === 404 || (status === 409 && data?.error === 'already_completed');
}

/**
 * /api/kiosk/state 의 응답을 결제 대기 화면의 다음 동작으로
 * - done: 직원이 결제를 받음
 * - expired: 토큰이 만료됐거나 체크인을 찾을 수 없음 (직원에게 문의)
 * - wait: 그대로 기다림 (통신 오류도 여기: 다음 주기에 다시 물음)
 */
export function interpretStateResponse({ status, data }) {
  if (isCheckinClosed({ status, data })) return 'expired';
  if (status === 200 && data?.success && data.step === 'done') return 'done';
  return 'wait';
}
