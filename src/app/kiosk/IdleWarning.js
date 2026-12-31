'use client';

import { IDLE_WARNING_MS } from '@/lib/kiosk/waiting';
import { Modal, primaryButton, useCountdown } from './ui';

const RADIUS = 54;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** 오래 만지지 않았을 때 계속할지 묻는 창. 어디를 눌러도 KioskApp 의 click 처리가 닫고 다시 시간을 잼 */
export default function IdleWarning({ t }) {
  const seconds = useCountdown(IDLE_WARNING_MS);
  const left = seconds / (IDLE_WARNING_MS / 1000);
  return (
    <Modal label={t.idleTitle} footer={<button type="button" className={primaryButton}>{t.idleContinue}</button>}>
      <div aria-hidden className="relative flex size-36 items-center justify-center">
        <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90">
          <circle cx="60" cy="60" r={RADIUS} fill="none" strokeWidth="10" className="stroke-surface-light" />
          <circle cx="60" cy="60" r={RADIUS} fill="none" strokeWidth="10" strokeDasharray={CIRCUMFERENCE} strokeDashoffset={CIRCUMFERENCE * (1 - left)} className="stroke-brand transition-[stroke-dashoffset] duration-300" />
        </svg>
        <span className="text-h2 font-bold text-title">{seconds}</span>
      </div>
      <h2 className="text-h3 font-bold text-title">{t.idleTitle}</h2>
      <p className="text-h5 text-subtle">{t.idleBody(seconds)}</p>
    </Modal>
  );
}
