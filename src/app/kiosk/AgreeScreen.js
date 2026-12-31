'use client';

import { useRef, useState } from 'react';
import { ChevronRight, FileText } from 'lucide-react';
import { termsFor } from '@/lib/kiosk/terms';
import SignaturePad from './SignaturePad';
import { BackNext, CheckCard, ErrorLine, Heading, Screen, Sheet, primaryButton } from './ui';

const NOTICE_KEYS = ['notice1', 'notice2', 'notice3', 'notice4', 'notice5'];

// 새 탭을 열면 전체 화면의 키오스크에서 돌아올 수 없으므로, 약관은 화면을 덮는 창 안에 보임
function TermsSheet({ pdf, t, onClose }) {
  return (
    <Sheet label={t.termsPdf} footer={<button type="button" className={primaryButton} onClick={onClose}>{t.close}</button>}>
      <iframe src={`${pdf}#toolbar=0&navpanes=0&view=FitH`} title={t.termsPdf} className="w-full flex-1 border-2 border-line" />
    </Sheet>
  );
}

export function AgreeScreen({ state, t, actions }) {
  const [agreed, setAgreed] = useState(false);
  const [signed, setSigned] = useState(false);
  const padRef = useRef(null);
  const missing = [!agreed && t.fieldAgree, !signed && t.fieldSign].filter(Boolean);

  return (
    <Screen
      note={missing.length > 0 && t.remaining(missing.join(t.listSeparator))}
      footer={<BackNext backLabel={t.back} onBack={() => actions.back('idCards')} nextLabel={state.busy ? t.saving : t.agreeSubmit} onNext={() => actions.submitAgree(padRef.current.toDataUrl())} disabled={state.busy || missing.length > 0} />}
    >
      <Heading title={t.agreeTitle} hint={t.agreeHint} />
      <ol className="border-2 border-line px-7 py-2">
        {NOTICE_KEYS.map((key, index) => (
          <li key={key} className="flex gap-5 border-b border-line-soft py-2.5 text-note text-body last:border-0">
            <span className="w-4 shrink-0 text-center font-bold text-brand">{index + 1}</span>
            <span>{t[key]}</span>
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => actions.setField('readingTerms', true)} className="mt-4 flex min-h-18 items-center gap-5 rounded-control border-2 border-line px-7 py-3 text-left active:bg-surface-soft">
        <FileText aria-hidden className="size-8 shrink-0 text-brand" />
        <span className="flex-1">
          <span className="block text-h5 font-medium text-brand">{t.termsPdf}</span>
          <span className="block text-note text-subtle">{t.termsPdfNote}</span>
        </span>
        <ChevronRight aria-hidden className="size-8 shrink-0 text-subtle" />
      </button>
      <div className="mt-4">
        <CheckCard checked={agreed} onChange={setAgreed}>{t.agreeCheck}</CheckCard>
      </div>
      <div className="mt-4">
        <SignaturePad padRef={padRef} onValidChange={setSigned} label={t.signLabel} clearLabel={t.signClear} />
      </div>
      <ErrorLine error={state.error} />
      {state.readingTerms && <TermsSheet pdf={termsFor(state.lang).pdf} t={t} onClose={() => actions.setField('readingTerms', false)} />}
    </Screen>
  );
}
