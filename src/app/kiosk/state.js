// 키오스크 화면의 상태와 이동 (steps.js 의 표가 허용한 이동만 받음)
import { FIRST_STEP, canTransition } from '@/lib/kiosk/steps';

export const INITIAL_STATE = { step: FIRST_STEP, lang: null, phone: '', surname: '', token: null, review: null, error: null, busy: false };

export function kioskReducer(state, action) {
  switch (action.type) {
    // 처음 화면으로: 입력·예약 내용·토큰을 모두 지움 (다음 손님에게 보이지 않게)
    case 'reset':
      return INITIAL_STATE;
    case 'go':
      return canTransition(state.step, action.to) ? { ...state, ...action.patch, step: action.to, error: null, busy: false } : state;
    case 'setField':
      return { ...state, [action.field]: action.value, error: null };
    case 'busy':
      return { ...state, busy: true, error: null };
    case 'fail':
      return { ...state, busy: false, error: action.error };
    default:
      return state;
  }
}
