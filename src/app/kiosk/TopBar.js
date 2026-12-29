'use client';

const PROGRESS = ['lookup', 'verify', 'review', 'idCards', 'agree', 'payment'];

/** 진행 표시와 '처음으로'. 결제를 기다리는 동안은 잘못 눌러 입력을 잃지 않도록 버튼을 숨김 */
export default function TopBar({ step, t, onRestart }) {
  const current = PROGRESS.indexOf(step);
  if (current < 0) return null;
  return (
    <div className="mb-8 flex h-14 items-center justify-between gap-6">
      <ol aria-label={`${current + 1} / ${PROGRESS.length}`} className="flex flex-1 gap-2">
        {PROGRESS.map((name, index) => (
          <li key={name} className={`h-2 flex-1 rounded-full ${index <= current ? 'bg-ink-black' : 'bg-cloud-gray'}`} />
        ))}
      </ol>
      {step !== 'payment' && (
        <button type="button" onClick={onRestart} className="h-14 rounded px-4 text-xl font-semibold text-black/60 active:bg-mist-gray">{t.restart}</button>
      )}
    </div>
  );
}
