'use client';

import { useCallback, useEffect, useReducer, useRef } from 'react';
import { MESSAGES } from '@/lib/kiosk/messages';
import { buildSubmission, previewUrlsOf } from '@/lib/kiosk/guestForm';
import { isUsablePhone } from '@/lib/kiosk/lookup';
import { nextStep } from '@/lib/kiosk/steps';
import { POLL_INTERVAL_MS, interpretStateResponse, isIdleExempt } from '@/lib/kiosk/waiting';
import { prepareImage } from './imagePrep';
import { INITIAL_STATE, kioskReducer } from './state';
import { SCREENS, HandoffScreen } from './screens';

// 2분 동안 아무것도 누르지 않으면 입력을 모두 지우고 처음 화면으로 (결제를 기다리는 동안은 제외: waiting.js 의 isIdleExempt)
const RESUME_STEPS = ['payment', 'done'];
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

  // 최신 상태 (비동기 처리와 타이머에서 읽음)
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });
  const photoNonce = useRef(0);

  const revoke = (urls) => urls.forEach((url) => URL.revokeObjectURL(url));

  // 처음으로: 입력·사진 미리보기·예약 내용·토큰을 모두 지움 (다음 손님에게 보이지 않게)
  const reset = useCallback(() => {
    revoke(previewUrlsOf(stateRef.current.guests));
    dispatch({ type: 'reset' });
  }, []);

  useEffect(() => {
    const arm = () => {
      clearTimeout(idleTimer.current);
      idleTimer.current = setTimeout(() => {
        // 결제 대기 중이면 지우지 않고 다시 2분을 잼 (대기가 끊기면 다음 만기에 지움)
        if (isIdleExempt(stateRef.current)) arm();
        else reset();
      }, IDLE_MS);
    };
    arm();
    const events = ['pointerdown', 'keydown', 'touchstart'];
    events.forEach((name) => window.addEventListener(name, arm, { passive: true }));
    return () => {
      clearTimeout(idleTimer.current);
      events.forEach((name) => window.removeEventListener(name, arm));
    };
  }, [reset]);

  // 결제를 기다리는 동안 5초마다 직원이 결제를 받았는지 물음. 토큰이 끊기면 그만 묻고 직원에게 문의하는 화면으로
  const waiting = state.step === 'payment' && !state.waitExpired && Boolean(state.token);
  useEffect(() => {
    if (!waiting) return undefined;
    let cancelled = false;
    const poll = async () => {
      try {
        const result = await postJson('/api/kiosk/state', { token: stateRef.current.token });
        if (cancelled) return;
        const next = interpretStateResponse(result);
        if (next === 'done') dispatch({ type: 'go', to: 'done' });
        else if (next === 'expired') dispatch({ type: 'waitExpired' });
      } catch {
        // 통신 오류: 다음 주기에 다시 물음
      }
    };
    const timer = setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [waiting]);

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
    // 이용자 목록의 변경. 지우거나 서류 종류를 바꿀 때는 그 사람의 사진 미리보기를 먼저 해제함
    guestChange(change) {
      const guest = stateRef.current.guests.find((d) => d.key === change.key);
      if (guest && (change.type === 'remove' || (change.type === 'kind' && change.kind !== guest.kind))) revoke(previewUrlsOf([guest]));
      dispatch({ type: 'guests', change });
    },
    async uploadPhoto(key, slot, file) {
      const token = stateRef.current.token;
      const guestIndex = stateRef.current.guests.findIndex((d) => d.key === key);
      if (!token || guestIndex < 0) return;
      let blob;
      try {
        blob = await prepareImage(file);
      } catch {
        return dispatch({ type: 'fail', error: t.photoFailed });
      }
      const previous = stateRef.current.guests[guestIndex]?.photos[slot];
      if (previous) revoke([previous.previewUrl]);
      const nonce = ++photoNonce.current;
      dispatch({ type: 'guests', change: { type: 'photoStart', key, slot, nonce, previewUrl: URL.createObjectURL(blob) } });

      const form = new FormData();
      form.set('token', token);
      form.set('slot', slot);
      form.set('guestIndex', String(guestIndex));
      form.set('file', blob, 'photo.jpg');
      let photoId = null;
      try {
        const response = await fetch('/api/kiosk/id-cards/photo', { method: 'POST', body: form });
        const data = await response.json().catch(() => ({}));
        if (response.status === 401 && data?.error?.startsWith('kiosk_')) return window.location.reload();
        if (data.success) photoId = data.photoId;
      } catch {
        // 네트워크 오류: photoId 가 null 인 채로 실패 표시
      }
      dispatch({ type: 'guests', change: { type: 'photoDone', key, slot, nonce, photoId } });
    },
    async submitIdCards() {
      if (state.busy) return;
      dispatch({ type: 'busy' });
      try {
        const { data } = await postJson('/api/kiosk/id-cards', { token: state.token, guests: buildSubmission(state.guests) });
        if (!data.success) return dispatch({ type: 'fail', error: t.errorNetwork });
        dispatch({ type: 'go', to: 'agree' });
      } catch {
        dispatch({ type: 'fail', error: t.errorNetwork });
      }
    },
    async submitAgree(signature) {
      if (state.busy) return;
      dispatch({ type: 'busy' });
      try {
        const { data } = await postJson('/api/kiosk/agree', { token: state.token, accepted: true, signature });
        if (!data.success) return dispatch({ type: 'fail', error: t.errorNetwork });
        dispatch({ type: 'go', to: 'payment' });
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
        // 이미 결제 대기·완료인 체크인은 그 화면으로 (신분증·서명은 서버에 있어 다시 받지 않음). 그 앞 단계는 확인 화면부터 다시
        const patch = { token: data.token, review: data.review, surname: '' };
        dispatch(RESUME_STEPS.includes(data.step) ? { type: 'resume', to: data.step, patch } : { type: 'go', to: 'review', patch });
      } catch {
        dispatch({ type: 'fail', error: t.errorNetwork });
      }
    }
  };

  const Screen = SCREENS[state.step] || HandoffScreen;
  return <Screen state={state} t={t} actions={actions} />;
}
