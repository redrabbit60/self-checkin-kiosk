'use client';

import { useState } from 'react';
import Image from 'next/image';
import { RotateCcw } from 'lucide-react';
import { Marker, Modal, primaryButton, secondaryButton } from './ui';

// 손님에게 보이는 진행 단계. 예약을 찾는 세 화면은 하나로 묶고, 그 안의 진행은 선의 길이로 보임
const STAGES = [
  { labelKey: 'stageBooking', steps: ['lookup', 'verify', 'review'] },
  { labelKey: 'stageId', steps: ['idCards'] },
  { labelKey: 'stageAgree', steps: ['agree'] },
  { labelKey: 'stagePayment', steps: ['payment'] }
];

function Stepper({ step, t }) {
  const current = step === 'done' ? STAGES.length : STAGES.findIndex((stage) => stage.steps.includes(step));
  return (
    <ol className="flex gap-3 px-10">
      {STAGES.map(({ labelKey, steps }, index) => {
        const done = index < current;
        const active = index === current;
        const filled = done ? 1 : active ? (steps.indexOf(step) + 1) / steps.length : 0;
        return (
          <li key={labelKey} aria-current={active ? 'step' : undefined} className="flex-1">
            <span aria-hidden className="block h-1 bg-line-soft">
              <span className="block h-full bg-brand transition-[width] duration-300" style={{ width: `${filled * 100}%` }} />
            </span>
            <span className={`mt-3 flex items-center gap-2.5 text-note font-medium ${done || active ? 'text-title' : 'text-subtle'}`}>
              <Marker done={done} active={active}>{index + 1}</Marker>
              {t[labelKey]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * 위쪽 띠: 이름, '처음으로', 진행 단계
 * 결제를 기다리는 동안은 잘못 눌러 입력을 잃지 않도록 '처음으로'를 숨김
 * @param {boolean} props.confirmRestart 본인 확인 뒤에는 다시 넣을 것이 많으므로 한 번 묻고 돌아감
 */
export default function TopBar({ step, t, confirmRestart, onRestart }) {
  const [asking, setAsking] = useState(false);
  return (
    <header className="shrink-0 border-b border-line-soft pb-5">
      <div className="flex h-20 items-center gap-4 px-10">
        <Image src="/logo.svg" alt="" width={44} height={44} className="size-11" />
        <span className="flex-1 text-h5 font-bold text-title">{t.appName}</span>
        {step !== 'payment' && step !== 'done' && (
          <button type="button" onClick={() => (confirmRestart ? setAsking(true) : onRestart())} className="-mr-4 flex h-14 items-center gap-2.5 rounded-control px-4 text-h5 font-medium text-subtle active:bg-surface-soft">
            <RotateCcw aria-hidden className="size-6" />
            {t.restart}
          </button>
        )}
      </div>
      <Stepper step={step} t={t} />
      {asking && (
        <Modal
          label={t.restartTitle}
          footer={(
            <>
              <button type="button" className={secondaryButton} onClick={onRestart}>{t.restartConfirm}</button>
              <button type="button" className={primaryButton} onClick={() => setAsking(false)}>{t.idleContinue}</button>
            </>
          )}
        >
          <h2 className="text-h3 font-bold text-title">{t.restartTitle}</h2>
          <p className="text-h5 text-subtle">{t.restartBody}</p>
        </Modal>
      )}
    </header>
  );
}
