'use client';

import { useRef, useState } from 'react';
import { TERMS_PDF_PATH } from '@/lib/kiosk/terms';
import SignaturePad from './SignaturePad';
import { ErrorLine, Heading, primaryButton, secondaryButton } from './ui';

const NOTICE_KEYS = ['notice1', 'notice2', 'notice3', 'notice4', 'notice5'];

export function AgreeScreen({ state, t, actions }) {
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
        <a href={TERMS_PDF_PATH} target="_blank" rel="noopener noreferrer" className={`${secondaryButton} flex items-center justify-center`}>
          {t.termsPdf}
        </a>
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
    </section>
  );
}
