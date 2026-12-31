'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import { ArrowRight, BellRing, Check, CreditCard, Delete, IdCard, Phone, Signature } from 'lucide-react';
import { LANGUAGE_CHOICES, MESSAGES } from '@/lib/kiosk/messages';
import { formatDateTime, formatJpy, groupPhoneDigits } from '@/lib/kiosk/format';
import { MIN_PHONE_DIGITS } from '@/lib/kiosk/lookup';
import { DONE_RESET_MS } from '@/lib/kiosk/waiting';
import { AgreeScreen } from './AgreeScreen';
import { IdCardsScreen } from './IdCardsScreen';
import Keyboard, { controlKey, letterKey } from './Keyboard';
import { Alert, BackNext, EntryDisplay, Heading, Screen, StatusBody, Summary, primaryButton, secondaryButton, useCountdown } from './ui';

// 단계 → 화면. 단계를 더할 때는 steps.js 의 표와 여기에 화면을 더하면 됨
// (steps.js 의 표에는 있어도 여기에 없는 단계는 HandoffScreen: 직원이 이어서 안내)

const FLOW_ICONS = [Phone, IdCard, Signature, CreditCard];

// 언어를 아직 고르기 전이므로, 인사는 3개 언어를 같은 크기로, 버튼은 각자의 언어로 보임
function LanguageScreen({ actions }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-1 flex-col justify-between bg-brand-deep px-10 py-14 text-white">
        <Image src="/logo.svg" alt="" width={96} height={96} priority className="size-20" />
        <div className="flex flex-col gap-5">
          {LANGUAGE_CHOICES.map(({ code }) => (
            <p key={code} lang={code} className="text-h2 font-bold">{MESSAGES[code].welcome}</p>
          ))}
        </div>
        <div aria-hidden className="flex items-center justify-between text-brand-accent">
          {FLOW_ICONS.map((Icon, index) => (
            <div key={index} className="contents">
              {index > 0 && <span className="mx-4 h-0.5 flex-1 bg-brand-accent/40" />}
              <span className="flex size-20 items-center justify-center rounded-full border-2 border-brand-accent/60"><Icon className="size-10" strokeWidth={1.75} /></span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-4 px-10 py-12">
        {LANGUAGE_CHOICES.map(({ code, label }) => (
          <button key={code} type="button" lang={code} onClick={() => actions.selectLanguage(code)} className="flex min-h-32 items-center gap-6 rounded-control border-2 border-line bg-white py-5 pl-8 pr-6 text-left active:border-brand active:bg-brand-soft">
            <span className="flex flex-1 flex-col gap-1.5">
              <span className="text-h3 font-bold text-title">{label}</span>
              <span className="text-note text-subtle">{MESSAGES[code].languageHint}</span>
            </span>
            <span aria-hidden className="flex size-16 shrink-0 items-center justify-center rounded-control bg-brand text-white"><ArrowRight className="size-8" /></span>
          </button>
        ))}
      </div>
    </div>
  );
}

const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

function LookupScreen({ state, t, actions }) {
  const setPhone = (value) => actions.setField('phone', value.slice(0, 16));
  const digitCount = state.phone.replace(/\D/g, '').length;
  const digitKey = `${letterKey} h-26 text-h2`;
  const editKey = `${controlKey} h-26`;
  return (
    <Screen
      footer={<BackNext backLabel={t.back} onBack={() => actions.back('language')} nextLabel={state.busy ? t.checking : t.next} onNext={actions.submitLookup} disabled={state.busy || digitCount < MIN_PHONE_DIGITS} />}
    >
      <Heading title={t.lookupTitle} hint={t.lookupHint} />
      <EntryDisplay label={t.phoneLabel} value={groupPhoneDigits(state.phone)} placeholder={t.phonePlaceholder} error={state.error} />
      <div className="mt-auto grid grid-cols-3 gap-3">
        {KEYPAD.map((digit) => (
          <button key={digit} type="button" className={digitKey} onClick={() => setPhone(state.phone + digit)}>{digit}</button>
        ))}
        <button type="button" className={editKey} onClick={() => setPhone('')}>{t.keypadClear}</button>
        <button type="button" className={digitKey} onClick={() => setPhone(state.phone + '0')}>0</button>
        <button type="button" className={editKey} onClick={() => setPhone(state.phone.slice(0, -1))}><Delete aria-hidden className="size-8" />{t.keypadDelete}</button>
      </div>
    </Screen>
  );
}

const MAX_SURNAME_LENGTH = 40;

function VerifyScreen({ state, t, actions }) {
  const kana = state.nameKind === 'kana';
  return (
    <Screen
      footer={<BackNext backLabel={t.back} onBack={() => actions.back('lookup')} nextLabel={state.busy ? t.checking : t.next} onNext={actions.submitVerify} disabled={state.busy || !state.surname.trim()} />}
    >
      <Heading title={t.verifyTitle} hint={kana ? t.verifyHintKana : t.verifyHint} />
      <EntryDisplay label={kana ? t.surnameLabelKana : t.surnameLabel} value={state.surname} placeholder={kana ? 'ヤマダ' : 'KIM'} error={state.error} />
      <div className="mt-auto">
        <Keyboard layout={state.nameKind} value={state.surname} maxLength={MAX_SURNAME_LENGTH} onChange={(value) => actions.setField('surname', value)} t={t} />
      </div>
    </Screen>
  );
}

/** 언제·어디서: 예약 확인과 완료 화면에서 함께 씀 */
function BookingCard({ review, lang, t }) {
  return (
    <div className="border-2 border-line text-left">
      <div className="flex flex-col gap-1 border-b border-line-soft px-8 py-6">
        <p className="text-note text-subtle">{t.reviewSpace}</p>
        <p className="text-h3 font-bold text-title">{review.spaceName}</p>
      </div>
      <div className="flex items-center gap-6 px-8 py-6">
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-note text-subtle">{t.reviewStart}</p>
          <p className="text-h4 font-medium text-title">{formatDateTime(lang, review.startDate, review.startTime)}</p>
        </div>
        <ArrowRight aria-hidden className="size-8 shrink-0 text-brand" />
        <div className="flex flex-1 flex-col gap-1">
          <p className="text-note text-subtle">{t.reviewEnd}</p>
          <p className="text-h4 font-medium text-title">{formatDateTime(lang, review.endDate, review.endTime)}</p>
        </div>
      </div>
    </div>
  );
}

function ReviewScreen({ state, t, actions }) {
  const { review, lang } = state;
  if (!review) return null;
  const options = review.options.length === 0
    ? t.reviewNoOptions
    : review.options.map((o) => <span key={o.key} className="block">{o.name} {t.quantity(o.qty)}</span>);
  return (
    <Screen footer={<button type="button" className={primaryButton} onClick={() => actions.advance()}><Check aria-hidden className="size-8" />{t.reviewConfirm}</button>}>
      <Heading title={t.reviewTitle} />
      <div className="flex flex-col gap-6">
        <BookingCard review={review} lang={lang} t={t} />
        <Summary
          rows={[[t.reviewPlan, review.plan.name], [t.reviewOptions, options], [t.reviewEmail, review.maskedEmail], [t.reviewPhone, review.maskedPhone]]}
          totalLabel={t.reviewTotal}
          total={formatJpy(review.totalPriceJpy)}
        />
        <Alert>{t.reviewPlanNote}</Alert>
      </div>
    </Screen>
  );
}

/** 직원에게 넘기는 화면 (이 키오스크에서 더 할 수 있는 일이 없을 때) */
function CallStaff({ title, body, restartLabel, onRestart }) {
  return (
    <Screen footer={<button type="button" className={secondaryButton} onClick={onRestart}>{restartLabel}</button>}>
      <StatusBody Icon={BellRing} title={title} body={body} />
    </Screen>
  );
}

export function HandoffScreen({ t, actions }) {
  return <CallStaff title={t.handoffTitle} body={t.handoffBody} restartLabel={t.restart} onRestart={actions.reset} />;
}

// 2 단계에서 이 화면이 카드 결제 화면으로 바뀜. 지금은 직원이 결제를 받음
// 직원이 결제를 받는 동안 보이는 화면 (KioskApp 이 5초마다 서버에 묻다가 결제가 끝나면 완료 화면으로 옮김)
// 처음으로 돌아가는 버튼은 두지 않음 (잘못 눌러 입력을 다시 하지 않도록. 2분이 지나도 지워지지 않음). 토큰이 끊긴 뒤에만 버튼과 안내가 바뀜
function PaymentScreen({ state, t, actions }) {
  if (state.waitExpired) return <CallStaff title={t.paymentExpiredTitle} body={t.paymentExpiredBody} restartLabel={t.restart} onRestart={actions.reset} />;
  const { review } = state;
  return (
    <Screen>
      <StatusBody Icon={BellRing} title={t.paymentTitle} body={t.paymentBody}>
        {review && <Summary rows={[[t.reviewSpace, review.spaceName], [t.reviewPlan, review.plan.name]]} totalLabel={t.paymentAmount} total={formatJpy(review.totalPriceJpy)} />}
        <p role="status" className="flex items-center justify-center gap-4 text-note text-subtle">
          <span aria-hidden className="size-7 shrink-0 rounded-full border-4 border-brand-light border-t-brand motion-safe:animate-spin" />
          {t.paymentWaiting}
        </p>
      </StatusBody>
    </Screen>
  );
}

// 직원이 결제를 받으면 보이는 화면. 60초 뒤 또는 버튼으로 처음 화면으로
function DoneScreen({ state, t, actions }) {
  const { reset } = actions;
  const seconds = useCountdown(DONE_RESET_MS);
  useEffect(() => {
    const timer = setTimeout(reset, DONE_RESET_MS);
    return () => clearTimeout(timer);
  }, [reset]);
  return (
    <Screen note={t.doneAuto(seconds)} footer={<button type="button" className={primaryButton} onClick={reset}>{t.finish}</button>}>
      <StatusBody Icon={Check} title={t.doneTitle} body={`${t.doneThanks}\n${t.doneBody}`}>
        {state.review && <BookingCard review={state.review} lang={state.lang} t={t} />}
      </StatusBody>
    </Screen>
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
