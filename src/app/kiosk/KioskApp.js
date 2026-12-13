'use client';

import { useCallback, useEffect, useReducer, useRef } from 'react';
import { MESSAGES } from '@/lib/kiosk/messages';
import { isUsablePhone } from '@/lib/kiosk/lookup';
import { nextStep } from '@/lib/kiosk/steps';
import { INITIAL_STATE, kioskReducer } from './state';
import { SCREENS, HandoffScreen } from './screens';

// 2분 동안 아무것도 누르지 않으면 입력을 모두 지우고 처음 화면으로
const IDLE_MS = 2 * 60 * 1000;

async function postJson(url, body) {
  const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && data?.error?.startsWith('kiosk_')) window.location.reload();
  return { status: response.status, data };
}

export default function KioskApp() {
  const [state, dispatch] = useReducer(kioskReducer, INITIAL_STATE);
  const idleTimer = useRef(null);
  const t = MESSAGES[state.lang || 'ko'];

  const reset = useCallback(() => dispatch({ type: 'reset' }), []);

  useEffect(() => {
    const arm = () => {
      clearTimeout(idleTimer.current);
      idleTimer.current = setTimeout(reset, IDLE_MS);
    };
    arm();
    const events = ['pointerdown', 'keydown', 'touchstart'];
    events.forEach((name) => window.addEventListener(name, arm, { passive: true }));
    return () => {
      clearTimeout(idleTimer.current);
      events.forEach((name) => window.removeEventListener(name, arm));
    };
  }, [reset]);

  const actions = {
    reset,
    selectLanguage: (lang) => dispatch({ type: 'go', to: 'lookup', patch: { lang } }),
    back: (to) => dispatch({ type: 'go', to }),
    advance: () => dispatch({ type: 'go', to: nextStep(state.step) }),
    setField: (field, value) => dispatch({ type: 'setField', field, value }),
    async submitLookup() {
      if (state.busy || !isUsablePhone(state.phone)) return;
      dispatch({ type: 'busy' });
      try {
        const { status, data } = await postJson('/api/kiosk/lookup', { phone: state.phone });
        if (status === 429) return dispatch({ type: 'fail', error: t.errorLocked(Math.max(1, Math.ceil((data.retryAfterSec || 60) / 60))) });
        if (!data.success) return dispatch({ type: 'fail', error: t.errorNetwork });
        if (data.count === 0) return dispatch({ type: 'fail', error: t.errorNotFound });
        dispatch({ type: 'go', to: 'verify' });
      } catch {
        dispatch({ type: 'fail', error: t.errorNetwork });
      }
    },
    async submitVerify() {
      if (state.busy || !state.surname.trim()) return;
      dispatch({ type: 'busy' });
      try {
        const { status, data } = await postJson('/api/kiosk/verify', { phone: state.phone, surname: state.surname, language: state.lang });
        if (status === 429) return dispatch({ type: 'fail', error: t.errorLocked(Math.max(1, Math.ceil((data.retryAfterSec || 60) / 60))) });
        if (status === 404) return dispatch({ type: 'fail', error: t.errorNotFound });
        if (!data.success) return dispatch({ type: 'fail', error: t.errorNetwork });
        dispatch({ type: 'go', to: 'review', patch: { token: data.token, review: data.review, surname: '' } });
      } catch {
        dispatch({ type: 'fail', error: t.errorNetwork });
      }
    }
  };

  const Screen = SCREENS[state.step] || HandoffScreen;
  return <Screen state={state} t={t} actions={actions} />;
}
