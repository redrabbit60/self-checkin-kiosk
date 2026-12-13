// 키오스크 체크인의 단계 모델 (순수 함수: 서버·화면·테스트 공용)
// 단계를 따로 저장하지 않고, 아래 표(STEP_TABLE)가 단계 순서와 이동 가능한 곳을 한곳에 가진다.
// 화면이 아직 없는 단계는 화면 표(src/app/kiosk/screens.js 의 SCREENS)에 화면만 더하면 이어진다.

export const STEP_TABLE = {
  language: { next: 'lookup', back: null },
  lookup: { next: 'verify', back: 'language' },
  verify: { next: 'review', back: 'lookup' },
  // 본인 확인이 끝난 뒤에는 확인 → 신분증 → 동의 사이에서만 오갈 수 있음 (본인 확인 화면으로는 못 돌아가고, 다시 하려면 처음부터)
  review: { next: 'idCards', back: null },
  idCards: { next: 'agree', back: 'review' },
  agree: { next: 'payment', back: 'idCards' },
  payment: { next: 'done', back: null },
  done: { next: null, back: null }
};

export const STEPS = Object.keys(STEP_TABLE);
export const FIRST_STEP = STEPS[0];

export function isStep(value) {
  return Object.hasOwn(STEP_TABLE, value);
}

/**
 * from → to 로 옮길 수 있는지
 * - 앞으로는 표의 next 한 칸만
 * - 뒤로는 표의 back 한 칸만
 * - 처음(FIRST_STEP)으로는 어디서든 (시간 초과·'처음으로')
 */
export function canTransition(from, to) {
  if (!isStep(from) || !isStep(to)) return false;
  if (to === FIRST_STEP) return true;
  const row = STEP_TABLE[from];
  return row.next === to || row.back === to;
}

/** 다음 단계 (마지막이면 null) */
export function nextStep(step) {
  return isStep(step) ? STEP_TABLE[step].next : null;
}

/**
 * 저장된 체크인 행이 증명하는 가장 앞 단계 (키오스크가 새로고침·재시작돼도 이어서 시작하기 위한 값)
 * 체크인 행이 있으면 본인 확인은 끝난 것이므로 review 부터
 * @param {{agreedAt?: Date|null, paidAt?: Date|null, completedAt?: Date|null, guestsJson?: string}|null} checkin
 * @returns {string|null} 체크인 행이 없으면 null
 */
export function deriveStep(checkin) {
  if (!checkin) return null;
  if (checkin.completedAt || checkin.paidAt) return 'done';
  if (checkin.agreedAt) return 'payment';
  if (parseGuests(checkin.guestsJson).length > 0) return 'agree';
  return 'review';
}

/** guestsJson 을 배열로 (깨졌거나 배열이 아니면 빈 배열) */
export function parseGuests(json) {
  try {
    const parsed = JSON.parse(json || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
