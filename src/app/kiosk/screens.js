'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import { LANGUAGE_CHOICES, LANGUAGE_PROMPT, MESSAGES } from '@/lib/kiosk/messages';
import { formatDateTime, formatJpy } from '@/lib/kiosk/format';
import { MIN_PHONE_DIGITS } from '@/lib/kiosk/lookup';
import { DONE_RESET_MS } from '@/lib/kiosk/waiting';
import { AgreeScreen } from './AgreeScreen';
import { IdCardsScreen } from './IdCardsScreen';
import { ErrorLine, Heading, primaryButton, secondaryButton } from './ui';

// 단계 → 화면. 단계를 더할 때는 steps.js 의 표와 여기에 화면을 더하면 됨
// (steps.js 의 표에는 있어도 여기에 없는 단계는 HandoffScreen: 직원이 이어서 안내)

function LanguageScreen({ actions }) {
  return (
    <section className="my-auto flex flex-col gap-10">
      <div className="flex flex-col items-center gap-6 text-center">
        <Image src="/logo.svg" alt="" width={96} height={96} priority className="h-24 w-auto" />
        <p className="text-2xl font-semibold text-black/70">{LANGUAGE_PROMPT}</p>
      </div>
      <div className="flex flex-col gap-5">
        {LANGUAGE_CHOICES.map(({ code, label }) => (
          <button key={code} type="button" onClick={() => actions.selectLanguage(code)} className="h-28 rounded-2xl border-2 border-ink-black text-4xl font-bold active:bg-mist-gray">
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}

const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

function LookupScreen({ state, t, actions }) {
  const setPhone = (value) => actions.setField('phone', value.slice(0, 16));
  const digitCount = state.phone.replace(/\D/g, '').length;
  const keyClass = 'h-24 rounded-2xl border border-cloud-gray bg-mist-gray text-4xl font-semibold active:bg-cloud-gray';
  return (
    <section className="flex flex-1 flex-col">
      <Heading title={t.lookupTitle} hint={t.lookupHint} />
      <p className="mb-2 text-xl font-semibold text-black/60">{t.phoneLabel}</p>
      <output className="mb-6 flex h-24 items-center rounded border-2 border-ink-black px-6 text-5xl font-semibold tracking-wider" aria-live="polite">
        {state.phone || <span className="text-black/20">010 0000 0000</span>}
      </output>
      <div className="grid grid-cols-3 gap-4">
        {KEYPAD.map((digit) => (
          <button key={digit} type="button" className={keyClass} onClick={() => setPhone(state.phone + digit)}>{digit}</button>
        ))}
        <button type="button" className="h-24 rounded-2xl border border-cloud-gray text-xl font-semibold active:bg-mist-gray" onClick={() => setPhone('')}>{t.keypadClear}</button>
        <button type="button" className={keyClass} onClick={() => setPhone(state.phone + '0')}>0</button>
        <button type="button" className="h-24 rounded-2xl border border-cloud-gray text-xl font-semibold active:bg-mist-gray" onClick={() => setPhone(state.phone.slice(0, -1))}>{t.keypadDelete}</button>
      </div>
      <ErrorLine error={state.error} />
      <div className="mt-auto flex gap-4 pt-10">
        <button type="button" className={secondaryButton} onClick={() => actions.back('language')}>{t.back}</button>
        <button type="button" className={primaryButton} disabled={state.busy || digitCount < MIN_PHONE_DIGITS} onClick={actions.submitLookup}>
          {state.busy ? t.checking : t.next}
        </button>
      </div>
    </section>
  );
}

function VerifyScreen({ state, t, actions }) {
  return (
    <section className="flex flex-1 flex-col">
      <Heading title={t.verifyTitle} hint={t.verifyHint} />
      <label className="flex flex-col gap-3 text-xl font-semibold text-black/60">
        {t.surnameLabel}
        <input
          autoFocus
          value={state.surname}
          onChange={(e) => actions.setField('surname', e.target.value.replace(/[^A-Za-z\s'-]/g, '').slice(0, 40))}
          onKeyDown={(e) => e.key === 'Enter' && actions.submitVerify()}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          className="h-24 rounded border-2 border-ink-black px-6 text-5xl font-semibold uppercase tracking-wider outline-none select-text"
        />
      </label>
      <ErrorLine error={state.error} />
      <div className="mt-auto flex gap-4 pt-10">
        <button type="button" className={secondaryButton} onClick={() => actions.back('lookup')}>{t.back}</button>
        <button type="button" className={primaryButton} disabled={state.busy || !state.surname.trim()} onClick={actions.submitVerify}>
          {state.busy ? t.checking : t.next}
        </button>
      </div>
    </section>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex items-baseline justify-between gap-8 border-b border-mist-gray py-5">
      <dt className="shrink-0 text-xl font-semibold text-black/60">{label}</dt>
      <dd className="text-right text-2xl font-semibold">{children}</dd>
    </div>
  );
}

function ReviewScreen({ state, t, actions }) {
  const { review, lang } = state;
  if (!review) return null;
  return (
    <section className="flex flex-1 flex-col">
      <Heading title={t.reviewTitle} />
      <dl>
        <Row label={t.reviewSpace}>{review.spaceName}</Row>
        <Row label={t.reviewStart}>{formatDateTime(lang, review.startDate, review.startTime)}</Row>
        <Row label={t.reviewEnd}>{formatDateTime(lang, review.endDate, review.endTime)}</Row>
        <Row label={t.reviewPlan}>{review.plan.name}</Row>
        <Row label={t.reviewOptions}>
          {review.options.length === 0
            ? t.reviewNoOptions
            : review.options.map((o) => <span key={o.key} className="block">{o.name} {t.quantity(o.qty)}</span>)}
        </Row>
        <Row label={t.reviewTotal}>{formatJpy(review.totalPriceJpy)}</Row>
        <Row label={t.reviewEmail}>{review.maskedEmail}</Row>
        <Row label={t.reviewPhone}>{review.maskedPhone}</Row>
      </dl>
      <p className="mt-8 rounded bg-sea-wash p-6 text-xl font-medium leading-relaxed text-mint">{t.reviewPlanNote}</p>
      <div className="mt-auto flex gap-4 pt-10">
        <button type="button" className={secondaryButton} onClick={actions.reset}>{t.restart}</button>
        <button type="button" className={primaryButton} onClick={() => actions.advance()}>{t.reviewConfirm}</button>
      </div>
    </section>
  );
}

export function HandoffScreen({ state, t, actions }) {
  return (
    <section className="my-auto flex flex-col items-center gap-8 text-center">
      <h1 className="text-5xl font-bold leading-tight">{t.handoffTitle}</h1>
      <p className="text-3xl leading-relaxed text-black/70">{t.handoffBody}</p>
      <button type="button" className={`${secondaryButton} mt-8 max-w-sm`} onClick={actions.reset}>{(state.lang ? MESSAGES[state.lang] : t).restart}</button>
    </section>
  );
}

// 2 단계에서 이 화면이 카드 결제 화면으로 바뀜. 지금은 직원이 결제를 받음
// 직원이 결제를 받는 동안 보이는 화면 (KioskApp 이 5초마다 서버에 묻다가 결제가 끝나면 완료 화면으로 옮김)
// 처음으로 돌아가는 버튼은 두지 않음 (잘못 눌러 입력을 다시 하지 않도록. 2분이 지나도 지워지지 않음). 토큰이 끊긴 뒤에만 버튼과 안내가 바뀜
function PaymentScreen({ state, t, actions }) {
  if (state.waitExpired) {
    return (
      <section className="my-auto flex flex-col items-center gap-8 text-center">
        <h1 className="text-5xl font-bold leading-tight">{t.paymentExpiredTitle}</h1>
        <p className="text-3xl leading-relaxed text-black/70">{t.paymentExpiredBody}</p>
        <button type="button" className={`${secondaryButton} mt-8 max-w-sm`} onClick={actions.reset}>{t.restart}</button>
      </section>
    );
  }
  return (
    <section className="my-auto flex flex-col items-center gap-8 text-center">
      <h1 className="text-5xl font-bold leading-tight">{t.paymentTitle}</h1>
      <p className="text-3xl leading-relaxed text-black/70">{t.paymentBody}</p>
      {state.review && (
        <p className="text-3xl font-semibold">
          <span className="text-black/60">{t.paymentAmount}</span> {formatJpy(state.review.totalPriceJpy)}
        </p>
      )}
    </section>
  );
}

// 직원이 결제를 받으면 보이는 화면. 60초 뒤 또는 버튼으로 처음 화면으로
function DoneScreen({ t, actions }) {
  const { reset } = actions;
  useEffect(() => {
    const timer = setTimeout(reset, DONE_RESET_MS);
    return () => clearTimeout(timer);
  }, [reset]);
  return (
    <section className="my-auto flex flex-col items-center gap-8 text-center">
      <h1 className="text-5xl font-bold leading-tight">{t.doneTitle}</h1>
      <p className="text-3xl font-semibold leading-relaxed">{t.doneThanks}</p>
      <p className="text-3xl leading-relaxed text-black/70">{t.doneBody}</p>
      <button type="button" className={`${primaryButton} mt-8 max-w-sm`} onClick={reset}>{t.restart}</button>
    </section>
  );
}

export const SCREENS = {
  language: LanguageScreen,
  lookup: LookupScreen,
  verify: VerifyScreen,
  review: ReviewScreen,
  idCards: IdCardsScreen,
  agree: AgreeScreen,
  payment: PaymentScreen,
  done: DoneScreen
};
