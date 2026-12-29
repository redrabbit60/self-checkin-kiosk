'use client';

import { IDLE_WARNING_MS } from '@/lib/kiosk/waiting';
import { primaryButton } from './ui';

/** 오래 만지지 않았을 때 계속할지 묻는 창. 어디를 눌러도 KioskApp 의 click 처리가 닫고 다시 시간을 잼 */
export default function IdleWarning({ t }) {
  return (
    <div role="alertdialog" aria-modal="true" aria-label={t.idleTitle} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-10">
      <div className="flex w-full max-w-[38rem] flex-col gap-8 rounded-2xl bg-white p-10 text-center">
        <h2 className="text-4xl font-bold leading-tight">{t.idleTitle}</h2>
        <p className="text-2xl leading-relaxed text-black/70">{t.idleBody(IDLE_WARNING_MS / 1000)}</p>
        <button type="button" className={primaryButton}>{t.idleContinue}</button>
      </div>
    </div>
  );
}
