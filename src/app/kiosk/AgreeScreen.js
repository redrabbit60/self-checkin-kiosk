'use client';

import { useRef, useState } from 'react';
import { termsFor } from '@/lib/kiosk/terms';
import SignaturePad from './SignaturePad';
import { ErrorLine, Heading, Sheet, primaryButton, secondaryButton } from './ui';

const NOTICE_KEYS = ['notice1', 'notice2', 'notice3', 'notice4', 'notice5'];

// 새 탭을 열면 전체 화면의 키오스크에서 돌아올 수 없으므로, 약관은 화면을 덮는 창 안에 보임
function TermsSheet({ pdf, t, onClose }) {
  return (
    <Sheet label={t.termsPdf}>
      <iframe src={`${pdf}#toolbar=0&navpanes=0&view=FitH`} title={t.termsPdf} className="w-full flex-1 rounded border-2 border-cloud-gray" />
      <button type="button" className={`${primaryButton} mt-8 shrink-0`} onClick={onClose}>{t.close}</button>
    </Sheet>
  );
}

export function AgreeScreen({ state, t, actions }) {
  const [readingTerms, setReadingTerms] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [signed, setSigned] = useState(false);
  const padRef = useRef(null);

  return (
    <section className="flex flex-1 flex-col">
      <Heading title={t.agreeTitle} hint={t.agreeHint} />
      <ol className="flex flex-col gap-5 rounded-2xl border-2 border-cloud-gray p-6">
        {NOTICE_KEYS.map((key, index) => (
          <li key={key} className="flex gap-4 text-2xl leading-relaxed">
            <span className="font-bold text-black/40">{index + 1}</span>
            <span>{t[key]}</span>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex flex-col gap-2">
        <button type="button" className={secondaryButton} onClick={() => setReadingTerms(true)}>{t.termsPdf}</button>
        <p className="text-lg text-black/60">{t.termsPdfNote}</p>
      </div>
      <label className="mt-8 flex items-center gap-5 text-2xl font-semibold">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="h-10 w-10 shrink-0 accent-ink-black" />
        {t.agreeCheck}
      </label>
      <div className="mt-6">
        <SignaturePad padRef={padRef} onValidChange={setSigned} label={t.signLabel} clearLabel={t.signClear} />
      </div>
      <ErrorLine error={state.error} />
      <div className="mt-auto flex gap-4 pt-10">
        <button type="button" className={secondaryButton} onClick={() => actions.back('idCards')}>{t.back}</button>
        <button type="button" className={primaryButton} disabled={state.busy || !agreed || !signed} onClick={() => actions.submitAgree(padRef.current.toDataUrl())}>
          {state.busy ? t.saving : t.agreeSubmit}
        </button>
      </div>
      {readingTerms && <TermsSheet pdf={termsFor(state.lang).pdf} t={t} onClose={() => setReadingTerms(false)} />}
    </section>
  );
}
