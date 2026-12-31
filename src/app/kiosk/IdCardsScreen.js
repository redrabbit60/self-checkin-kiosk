'use client';

import { useRef, useState } from 'react';
import { Camera, ChevronDown, CircleAlert, CircleCheck, LoaderCircle, Pencil, UserPlus } from 'lucide-react';
import { DOC_KINDS, KIND_IDS, SLOTS, requiredSlots } from '@/lib/kiosk/docKinds';
import { canSubmitGuests, isGuestReady, missingFields } from '@/lib/kiosk/guestForm';
import { MAX_GUESTS, MAX_NAME_LENGTH } from '@/lib/kiosk/guests';
import CameraSheet from './CameraSheet';
import Keyboard from './Keyboard';
import { BackNext, EntryDisplay, ErrorLine, Heading, Marker, RadioCard, Screen, Sheet, primaryButton, reveal, secondaryButton, smallButton } from './ui';

const PHOTO_STATUS = {
  uploading: { textKey: 'photoUploading', Icon: LoaderCircle, tone: 'text-subtle', box: 'border-line', spin: 'motion-safe:animate-spin' },
  ok: { textKey: 'photoDone', Icon: CircleCheck, tone: 'text-success', box: 'border-line', spin: '' },
  error: { textKey: 'photoFailed', Icon: CircleAlert, tone: 'text-error', box: 'border-error', spin: '' }
};

/** 서류 한 장. 줄 전체를 누르면 카메라가 열림 */
function PhotoSlot({ guest, slot, t, actions }) {
  const [shooting, setShooting] = useState(false);
  const photo = guest.photos[slot];
  const label = t[SLOTS[slot].labelKey];
  const status = photo && PHOTO_STATUS[photo.status];

  const onCapture = (blob) => {
    setShooting(false);
    actions.uploadPhoto(guest.key, slot, blob);
  };

  return (
    <>
      <button type="button" onClick={() => setShooting(true)} className={`flex min-h-24 w-full items-center gap-5 rounded-control border-2 py-3 pl-3 pr-5 text-left ${status ? `bg-white ${status.box}` : 'border-dashed border-line-strong bg-surface-soft'} active:bg-surface-light`}>
        <span className="flex h-18 w-24 shrink-0 items-center justify-center overflow-hidden bg-white text-brand">
          {photo ? (
            // 이 기기 안에서 만든 미리보기 주소라 이미지 최적화 대상이 아님
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo.previewUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <Camera aria-hidden className="size-9" />
          )}
        </span>
        <span className="flex flex-1 flex-col gap-1">
          <span className="text-h5 font-medium text-title">{label}</span>
          {status && (
            <span role="status" className={`flex items-center gap-2 text-note font-medium ${status.tone}`}>
              <status.Icon aria-hidden className={`size-6 shrink-0 ${status.spin}`} />
              {t[status.textKey]}
            </span>
          )}
        </span>
        <span className={`shrink-0 text-h5 font-medium ${photo ? 'text-subtle' : 'text-brand'}`}>{photo ? t.retakePhoto : t.takePhoto}</span>
      </button>
      {shooting && <CameraSheet title={label} ratio={SLOTS[slot].ratio} t={t} onCapture={onCapture} onClose={() => setShooting(false)} />}
    </>
  );
}

function NameField({ value, nameKind, t, onChange }) {
  const [editing, setEditing] = useState(false);
  const kana = nameKind === 'kana';
  const label = kana ? t.nameLabelKana : t.nameLabel;
  const placeholder = kana ? 'ヤマダ タロウ' : 'HONG GILDONG';
  return (
    <div>
      <p className="mb-2.5 text-h5 text-body">{label}</p>
      <button type="button" onClick={() => setEditing(true)} className="flex h-18 w-full items-center gap-4 overflow-hidden rounded-control border-2 border-line bg-white px-6 text-left text-h4 font-medium text-title active:bg-surface-soft">
        <span className={`flex-1 truncate ${value ? '' : 'font-normal text-placeholder'}`}>{value || t.tapToEnter}</span>
        <Pencil aria-hidden className="size-7 shrink-0 text-brand" />
      </button>
      {editing && (
        <Sheet label={label} footer={<button type="button" className={primaryButton} onClick={() => setEditing(false)}>{t.entryDone}</button>}>
          <EntryDisplay label={label} value={value} placeholder={placeholder} />
          <div className="mt-auto">
            <Keyboard layout={nameKind} value={value} maxLength={MAX_NAME_LENGTH} withSpace onChange={onChange} t={t} />
          </div>
        </Sheet>
      )}
    </div>
  );
}

/** 접힌 이용자: 이름과 입력이 끝났는지만 보이고, 누르면 펼쳐짐 */
function GuestRow({ guest, index, t, onOpen }) {
  const ready = isGuestReady(guest);
  return (
    <button type="button" aria-expanded={false} onClick={onOpen} className="flex min-h-20 w-full items-center gap-5 rounded-control border-2 border-line bg-white px-6 py-3 text-left active:bg-surface-soft">
      <Marker done={ready}>{index + 1}</Marker>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-h5 font-medium text-title">{guest.name || t.guestN(index + 1)}</span>
        <span className={`block text-note ${ready ? 'text-success' : 'text-subtle'}`}>{ready ? t.guestReady : t.guestNotReady}</span>
      </span>
      <ChevronDown aria-hidden className="size-8 shrink-0 text-subtle" />
    </button>
  );
}

function GuestCard({ cardRef, guest, index, canRemove, nameKind, t, actions }) {
  const photosRef = useRef(null);
  const change = (value) => actions.guestChange({ ...value, key: guest.key });
  const chooseKind = (kind) => {
    change({ type: 'kind', kind });
    reveal(photosRef);
  };
  return (
    <article ref={cardRef} className="flex flex-col gap-5 rounded-control border-2 border-brand p-6">
      <header className="flex min-h-12 items-center gap-5">
        <Marker done={isGuestReady(guest)}>{index + 1}</Marker>
        <h2 className="flex-1 text-h4 font-bold text-title">{t.guestN(index + 1)}</h2>
        {canRemove && <button type="button" onClick={() => change({ type: 'remove' })} className={smallButton}>{t.removeGuest}</button>}
      </header>
      <NameField value={guest.name} nameKind={nameKind} t={t} onChange={(value) => change({ type: 'name', value })} />
      <div role="radiogroup" aria-label={t.kindLabel} className="flex flex-col gap-2.5">
        <p className="text-h5 text-body">{t.kindLabel}</p>
        {KIND_IDS.map((kind) => (
          <RadioCard key={kind} selected={guest.kind === kind} onSelect={() => chooseKind(kind)}>{t[DOC_KINDS[kind].labelKey]}</RadioCard>
        ))}
      </div>
      {guest.kind && (
        <div ref={photosRef} className="flex scroll-mb-8 flex-col gap-2.5">
          <p className="text-h5 text-body">{t.photosLabel}</p>
          {requiredSlots(guest.kind).map((slot) => (
            <PhotoSlot key={`${guest.kind}-${slot}`} guest={guest} slot={slot} t={t} actions={actions} />
          ))}
        </div>
      )}
    </article>
  );
}

// 다음으로 갈 수 없는 이유: 아직 덜 넣은 첫 이용자의 남은 항목
function remainingNote(guests, t) {
  const index = guests.findIndex((guest) => !isGuestReady(guest));
  if (index < 0) return null;
  const labels = { name: t.fieldName, kind: t.kindLabel };
  const items = missingFields(guests[index]).map((field) => labels[field] || t[SLOTS[field].labelKey]).join(t.listSeparator);
  return guests.length > 1 ? t.remainingGuest(index + 1, items) : t.remaining(items);
}

export function IdCardsScreen({ state, t, actions }) {
  const { guests } = state;
  // 한 번에 한 사람만 펼침. 고른 사람이 없으면(처음, 추가·삭제한 직후) 마지막 사람
  const [openKey, setOpenKey] = useState(null);
  const open = guests.find((guest) => guest.key === openKey) || guests.at(-1);
  const cardRef = useRef(null);
  const openGuest = (key) => {
    setOpenKey(key);
    reveal(cardRef);
  };

  return (
    <Screen
      note={remainingNote(guests, t)}
      footer={<BackNext backLabel={t.back} onBack={() => actions.back('review')} nextLabel={state.busy ? t.saving : t.next} onNext={actions.submitIdCards} disabled={state.busy || !canSubmitGuests(guests)} />}
    >
      <Heading title={t.idCardsTitle} hint={t.idCardsHint} />
      <div className="flex flex-col gap-4">
        {guests.map((guest, index) => (guest === open
          ? <GuestCard key={guest.key} cardRef={cardRef} guest={guest} index={index} canRemove={guests.length > 1} nameKind={state.nameKind} t={t} actions={actions} />
          : <GuestRow key={guest.key} guest={guest} index={index} t={t} onOpen={() => openGuest(guest.key)} />))}
        {guests.length < MAX_GUESTS && (
          <button
            type="button"
            onClick={() => {
              actions.guestChange({ type: 'add' });
              openGuest(null);
            }}
            className={secondaryButton}
          >
            <UserPlus aria-hidden className="size-8 text-brand" />
            {t.addGuest}
          </button>
        )}
      </div>
      <ErrorLine error={state.error} />
      <p className="mt-5 text-note text-subtle">{t.idCardsNote}</p>
    </Screen>
  );
}
