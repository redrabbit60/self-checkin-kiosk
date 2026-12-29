// 키오스크 화면의 상태와 이동 (steps.js 의 표가 허용한 이동만 받음)
import { INITIAL_GUESTS, updateGuests } from '../../lib/kiosk/guestForm.js';
import { FIRST_STEP, canTransition } from '../../lib/kiosk/steps.js';

// visit: 처음 화면으로 돌아갈 때마다 오르는 손님 번호
export const INITIAL_STATE = { visit: 0, step: FIRST_STEP, lang: null, phone: '', nameKind: 'latin', surname: '', token: null, review: null, guests: INITIAL_GUESTS, error: null, busy: false, readingTerms: false, waitExpired: false };

export function kioskReducer(state, action) {
  // 서버의 답을 기다리는 사이에 처음 화면으로 돌아갔으면, 늦게 온 답(전 손님의 예약 내용)은 버림
  if (action.visit !== undefined && action.visit !== state.visit) return state;
  switch (action.type) {
    // 처음 화면으로: 입력·예약 내용·토큰을 모두 지움 (다음 손님에게 보이지 않게)
    case 'reset':
      return { ...INITIAL_STATE, visit: state.visit + 1 };
    case 'go':
      return canTransition(state.step, action.to) ? { ...state, ...action.patch, step: action.to, error: null, busy: false } : state;
    // 본인 확인 직후, 서버가 이미 결제 대기·완료라고 한 체크인은 그 단계로 바로 감
    case 'resume':
      return { ...state, ...action.patch, step: action.to, error: null, busy: false };
    case 'setField':
      return { ...state, [action.field]: action.value, error: null };
    // 신분증 화면의 이용자 목록 (사진 업로드 결과가 늦게 와도 오류 표시를 지우지 않음)
    case 'guests':
      return { ...state, guests: updateGuests(state.guests, action.change) };
    // 결제를 기다리는 동안 토큰이 끊김 (직원에게 문의하는 화면으로. 더 묻지 않음)
    case 'waitExpired':
      return { ...state, waitExpired: true };
    case 'busy':
      return { ...state, busy: true, error: null };
    case 'fail':
      return { ...state, busy: false, error: action.error };
    default:
      return state;
  }
}
