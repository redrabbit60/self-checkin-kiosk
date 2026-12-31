'use client';

// 키오스크 화면들이 함께 쓰는 부품: 버튼 모양, 화면의 뼈대, 제목·알림·입력 표시, 덮는 창
import { useEffect, useState } from 'react';
import { Check, CircleAlert, Info } from 'lucide-react';

const button = 'flex items-center justify-center gap-3 rounded-control font-medium transition-colors';
export const primaryButton = `${button} h-20 w-full bg-brand px-6 text-h4 text-white active:bg-brand-strong disabled:bg-surface-light disabled:text-placeholder`;
export const secondaryButton = `${button} h-20 w-full border-2 border-line bg-white px-6 text-h4 text-title active:bg-surface-soft`;
export const smallButton = `${button} h-14 shrink-0 border-2 border-line bg-white px-5 text-h5 text-title active:bg-surface-soft`;

const footerBar = 'shrink-0 border-t border-line-soft bg-white px-10 pb-10 pt-6';

/**
 * 화면 하나의 뼈대: 내용만 스크롤되고, 아래의 버튼은 늘 보임
 * @param {React.ReactNode} props.footer 아래에 나란히 두는 버튼
 * @param {string} props.note 버튼 위의 한 줄 (다음으로 갈 수 없는 이유 등)
 */
export function Screen({ children, footer, note }) {
  return (
    <>
      <section className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-10 pb-6 pt-7 motion-safe:animate-step-in">{children}</section>
      {footer && (
        <footer className={footerBar}>
          <p role="status" className="mb-4 min-h-6 text-note text-subtle empty:hidden">{note}</p>
          <div className="flex gap-4">{footer}</div>
        </footer>
      )}
    </>
  );
}

/** 아래 버튼 한 쌍. '이전'은 좁게, 앞으로 가는 버튼은 넓게 */
export function BackNext({ backLabel, onBack, nextLabel, onNext, disabled }) {
  return (
    <>
      <button type="button" className={`${secondaryButton} !w-1/3`} onClick={onBack}>{backLabel}</button>
      <button type="button" className={primaryButton} disabled={disabled} onClick={onNext}>{nextLabel}</button>
    </>
  );
}

export function Heading({ title, hint }) {
  return (
    <header className="mb-6 flex flex-col gap-2.5">
      <h1 className="text-h2 font-bold text-title">{title}</h1>
      {hint && <p className="text-h5 text-subtle">{hint}</p>}
    </header>
  );
}

const ALERT_TONES = {
  info: { Icon: Info, box: 'border-brand bg-brand-soft', icon: 'text-brand' },
  error: { Icon: CircleAlert, box: 'border-error bg-error-soft', icon: 'text-error' }
};

export function Alert({ tone = 'info', className = '', children, ...rest }) {
  const { Icon, box, icon } = ALERT_TONES[tone];
  return (
    <div className={`flex gap-4 border-l-[0.375rem] p-5 text-h5 text-body ${box} ${className}`} {...rest}>
      <Icon aria-hidden className={`mt-0.5 size-7 shrink-0 ${icon}`} />
      <p>{children}</p>
    </div>
  );
}

export function ErrorLine({ error }) {
  return error ? <Alert tone="error" role="alert" className="mt-6">{error}</Alert> : null;
}

/** 화면의 자판으로 넣은 값을 보이는 칸. 틀렸을 때의 안내는 칸 바로 아래에 붙임 */
export function EntryDisplay({ label, value, placeholder, error }) {
  return (
    <div className="mb-8">
      <p className="mb-3 text-h5 text-body">{label}</p>
      <output aria-live="polite" className={`flex h-24 items-center overflow-hidden whitespace-pre rounded-control border-[0.1875rem] bg-white px-6 text-h2 font-medium tracking-wide text-title ${error ? 'border-error' : 'border-brand'}`}>
        {value}
        <span aria-hidden className="mx-0.5 h-12 w-[0.1875rem] shrink-0 bg-brand motion-safe:animate-caret" />
        {!value && <span className="text-line-strong/60">{placeholder}</span>}
      </output>
      <ErrorLine error={error} />
    </div>
  );
}

/** 번호 또는 체크가 들어가는 동그라미 */
export function Marker({ done, active = true, children }) {
  const tone = done ? 'bg-brand text-white' : active ? 'bg-brand-light text-brand-ink' : 'bg-surface-light text-subtle';
  return (
    <span aria-hidden className={`flex size-9 shrink-0 items-center justify-center rounded-full text-h5 font-medium ${tone}`}>
      {done ? <Check className="size-6" strokeWidth={2.5} /> : children}
    </span>
  );
}

const optionBox = (selected) => (selected ? 'border-brand bg-brand-soft' : 'border-line bg-white active:bg-surface-soft');

/** 하나를 고르는 칸 */
export function RadioCard({ selected, onSelect, children }) {
  return (
    <button type="button" role="radio" aria-checked={selected} onClick={onSelect} className={`flex min-h-16 w-full items-center gap-5 rounded-control border-2 px-6 py-3 text-left text-h5 font-medium text-title ${optionBox(selected)}`}>
      <span aria-hidden className={`flex size-8 shrink-0 items-center justify-center rounded-full border-[0.1875rem] bg-white ${selected ? 'border-brand' : 'border-line-strong'}`}>
        {selected && <span className="size-4 rounded-full bg-brand" />}
      </span>
      {children}
    </button>
  );
}

/** 동의할 때 누르는 칸 (칸 전체가 눌림) */
export function CheckCard({ checked, onChange, children }) {
  return (
    <label className={`flex min-h-[4.5rem] items-center gap-5 rounded-control border-2 px-6 py-3 text-h5 font-medium text-title ${optionBox(checked)}`}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="sr-only" />
      <span aria-hidden className={`flex size-8 shrink-0 items-center justify-center rounded-control border-[0.1875rem] ${checked ? 'border-brand bg-brand text-white' : 'border-line-strong bg-white'}`}>
        {checked && <Check className="size-6" strokeWidth={3} />}
      </span>
      {children}
    </label>
  );
}

/** 금액을 정리한 회색 칸. rows: [라벨, 값] */
export function Summary({ rows, totalLabel, total }) {
  return (
    <dl className="bg-surface-soft p-8 text-left">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-8 pb-4 text-h5">
          <dt className="shrink-0 text-subtle">{label}</dt>
          <dd className="text-right font-medium text-title">{value}</dd>
        </div>
      ))}
      <div className="mt-2 flex items-center justify-between gap-8 border-t border-line pt-5">
        <dt className="text-h4 font-medium text-title">{totalLabel}</dt>
        <dd className="text-h2 font-bold text-title">{total}</dd>
      </div>
    </dl>
  );
}

/** 기다림·완료처럼 한 가지만 알리는 화면의 가운데 부분 */
export function StatusBody({ Icon, title, body, children }) {
  return (
    <div className="my-auto flex flex-col gap-10 py-6">
      <div className="flex flex-col items-center gap-6 text-center">
        <span aria-hidden className="flex size-36 items-center justify-center rounded-full bg-brand-light text-brand">
          <Icon className="size-18" strokeWidth={1.75} />
        </span>
        <h1 className="text-balance text-h1 font-bold text-title">{title}</h1>
        <p className="whitespace-pre-line text-balance text-lead text-subtle">{body}</p>
      </div>
      {children}
    </div>
  );
}

/** 지금 화면을 모두 덮는 창 */
export function Sheet({ label, children, footer }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={label} className="fixed inset-0 z-40 bg-surface-light">
      <div className="mx-auto flex h-full w-full max-w-[45rem] flex-col bg-white">
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-10 pb-8 pt-12">{children}</div>
        <div className={`${footerBar} flex gap-4`}>{footer}</div>
      </div>
    </div>
  );
}

/** 가운데에 뜨는 묻는 창 */
export function Modal({ label, children, footer }) {
  return (
    <div role="alertdialog" aria-modal="true" aria-label={label} className="fixed inset-0 z-50 flex items-center justify-center bg-title/70 p-10">
      <div className="w-full max-w-[37rem] rounded-control bg-white shadow-xl">
        <div className="flex flex-col items-center gap-5 text-balance px-10 py-12 text-center">{children}</div>
        <div className="flex gap-4 bg-surface-soft p-6">{footer}</div>
      </div>
    </div>
  );
}

/** 남은 시간(초). 화면에 보이기만 하고, 실제로 넘어가는 일은 부르는 쪽의 타이머가 함 */
export function useCountdown(ms) {
  const [seconds, setSeconds] = useState(Math.ceil(ms / 1000));
  useEffect(() => {
    const end = Date.now() + ms;
    const timer = setInterval(() => setSeconds(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 250);
    return () => clearInterval(timer);
  }, [ms]);
  return seconds;
}

/** 방금 생기거나 펼쳐진 곳이 가려져 있으면 보이게 옮김 (화면이 바뀐 다음에 재므로 한 프레임 뒤에 함) */
export function reveal(ref) {
  requestAnimationFrame(() => ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
}
