'use client';

// 키오스크 화면들이 함께 쓰는 버튼 모양과 제목·오류 줄
export const primaryButton = 'h-20 w-full rounded bg-ink-black px-8 text-2xl font-semibold text-white active:bg-graphite disabled:opacity-30';
export const secondaryButton = 'h-20 w-full rounded border-2 border-ink-black px-8 text-2xl font-semibold active:bg-mist-gray';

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
