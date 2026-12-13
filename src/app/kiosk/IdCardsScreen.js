'use client';

import { useRef } from 'react';
import { DOC_KINDS, KIND_IDS, SLOTS, requiredSlots } from '@/lib/kiosk/docKinds';
import { canSubmitGuests } from '@/lib/kiosk/guestForm';
import { MAX_GUESTS, MAX_NAME_LENGTH } from '@/lib/kiosk/guests';
import { ErrorLine, Heading, primaryButton, secondaryButton } from './ui';

function PhotoSlot({ guest, slot, t, actions }) {
  const inputRef = useRef(null);
  const photo = guest.photos[slot];
  const status = photo && { uploading: t.photoUploading, ok: t.photoDone, error: t.photoFailed }[photo.status];

  const onFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // 같은 사진을 다시 골라도 change 가 일어나도록
    if (file) actions.uploadPhoto(guest.key, slot, file);
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-xl font-semibold text-black/60">{t[SLOTS[slot].labelKey]}</p>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex h-56 w-full items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-ink-black active:bg-mist-gray"
      >
        {photo ? (
          // 이 기기 안에서 만든 미리보기 주소라 이미지 최적화 대상이 아님
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo.previewUrl} alt="" className="h-full w-full object-contain" />
        ) : (
          <span className="text-3xl font-bold">{t.takePhoto}</span>
        )}
      </button>
      {photo && (
        <div className="flex items-center justify-between gap-4">
          <span role="status" className={`text-xl font-semibold ${photo.status === 'error' ? 'text-error' : 'text-black/60'}`}>{status}</span>
          <button type="button" onClick={() => inputRef.current?.click()} className="h-14 rounded border-2 border-ink-black px-6 text-xl font-semibold active:bg-mist-gray">
            {t.retakePhoto}
          </button>
        </div>
      )}
      <input ref={inputRef} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
    </div>
  );
}

function GuestCard({ guest, index, canRemove, t, actions }) {
  const change = (value) => actions.guestChange({ ...value, key: guest.key });
  return (
    <article className="flex flex-col gap-6 rounded-2xl border-2 border-cloud-gray p-6">
      <header className="flex items-center justify-between gap-4">
        <h2 className="text-3xl font-bold">{t.guestN(index + 1)}</h2>
        {canRemove && (
          <button type="button" onClick={() => change({ type: 'remove' })} className="h-14 rounded border-2 border-ink-black px-6 text-xl font-semibold active:bg-mist-gray">
            {t.removeGuest}
          </button>
        )}
      </header>
      <label className="flex flex-col gap-3 text-xl font-semibold text-black/60">
        {t.nameLabel}
        <input
          value={guest.name}
          onChange={(e) => change({ type: 'name', value: e.target.value.replace(/[^A-Za-z\s'-]/g, '').slice(0, MAX_NAME_LENGTH) })}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          className="h-20 rounded border-2 border-ink-black px-6 text-3xl font-semibold uppercase tracking-wider outline-none select-text"
        />
      </label>
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-xl font-semibold text-black/60">{t.kindLabel}</legend>
        {KIND_IDS.map((kind) => (
          <button
            key={kind}
            type="button"
            aria-pressed={guest.kind === kind}
            onClick={() => change({ type: 'kind', kind })}
            className={`min-h-20 rounded border-2 border-ink-black px-6 py-3 text-left text-2xl font-semibold ${guest.kind === kind ? 'bg-ink-black text-white' : 'active:bg-mist-gray'}`}
          >
            {t[DOC_KINDS[kind].labelKey]}
          </button>
        ))}
      </fieldset>
      {guest.kind && (
        <div className="flex flex-col gap-6">
          {requiredSlots(guest.kind).map((slot) => (
            <PhotoSlot key={`${guest.kind}-${slot}`} guest={guest} slot={slot} t={t} actions={actions} />
          ))}
        </div>
      )}
    </article>
  );
}

export function IdCardsScreen({ state, t, actions }) {
  const { guests } = state;
  return (
    <section className="flex flex-1 flex-col">
      <Heading title={t.idCardsTitle} hint={t.idCardsHint} />
      <div className="flex flex-col gap-8">
        {guests.map((guest, index) => (
          <GuestCard key={guest.key} guest={guest} index={index} canRemove={guests.length > 1} t={t} actions={actions} />
        ))}
        {guests.length < MAX_GUESTS && (
          <button type="button" onClick={() => actions.guestChange({ type: 'add' })} className={secondaryButton}>{t.addGuest}</button>
        )}
      </div>
      <p className="mt-8 rounded bg-sea-wash p-6 text-xl font-medium leading-relaxed text-mint">{t.idCardsNote}</p>
      <ErrorLine error={state.error} />
      <div className="mt-auto flex gap-4 pt-10">
        <button type="button" className={secondaryButton} onClick={() => actions.back('review')}>{t.back}</button>
        <button type="button" className={primaryButton} disabled={state.busy || !canSubmitGuests(guests)} onClick={actions.submitIdCards}>
          {state.busy ? t.saving : t.next}
        </button>
      </div>
    </section>
  );
}
