'use client';

// 키오스크 화면들이 함께 쓰는 버튼 모양과 제목·오류 줄·입력 표시·덮는 창
export const primaryButton = 'h-20 w-full rounded bg-ink-black px-8 text-2xl font-semibold text-white active:bg-graphite disabled:opacity-30';
export const secondaryButton = 'h-20 w-full rounded border-2 border-ink-black px-8 text-2xl font-semibold active:bg-mist-gray';
export const smallButton = 'h-14 rounded border-2 border-ink-black px-6 text-xl font-semibold active:bg-mist-gray';

export function Heading({ title, hint }) {
  return (
    <header className="mb-10 flex flex-col gap-4">
      <h1 className="text-4xl font-bold leading-tight">{title}</h1>
      {hint && <p className="text-2xl leading-relaxed text-black/70">{hint}</p>}
    </header>
  );
}

export function ErrorLine({ error }) {
  return error ? <p role="alert" className="mt-6 rounded bg-error/[0.06] p-5 text-xl font-medium leading-relaxed text-error">{error}</p> : null;
}

/** 화면의 자판으로 넣은 값을 보이는 칸 */
export function EntryDisplay({ label, value, placeholder }) {
  return (
    <div className="mb-6 flex flex-col gap-3">
      <p className="text-xl font-semibold text-black/60">{label}</p>
      <output className="flex h-24 items-center overflow-hidden whitespace-pre rounded border-2 border-ink-black px-6 text-4xl font-semibold tracking-wider" aria-live="polite">
        {value || <span className="text-black/20">{placeholder}</span>}
      </output>
    </div>
  );
}

/** 지금 화면을 모두 덮는 창 */
export function Sheet({ label, children }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={label} className="fixed inset-0 z-40 overflow-y-auto bg-white">
      <div className="mx-auto flex min-h-full w-full max-w-[45rem] flex-col px-10 py-12">{children}</div>
    </div>
  );
}
