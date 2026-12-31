// 이용하는 사람의 서류 종류와, 종류마다 찍어야 하는 사진 (순수 데이터: 서버·화면·테스트 공용)
// 직원이 서류 규칙을 바꿀 때는 이 표만 고침. 문구는 messages.js 의 labelKey 로 찾음

// 사진 한 장의 자리(slot). 파일 이름에도 들어가므로 소문자와 밑줄만 씀
// ratio: 카메라 화면에 그리는 안내선의 가로세로 비 (카드 85.6×54mm, 여권 125×88mm)
export const SLOTS = {
  jp_id_card: { labelKey: 'slotJpIdCard', ratio: 1.585 },
  kr_id_card: { labelKey: 'slotKrIdCard', ratio: 1.585 },
  support_doc: { labelKey: 'slotSupportDoc', ratio: 1.42 },
  passport: { labelKey: 'slotPassport', ratio: 1.42 }
};

export const DOC_KINDS = {
  jp: { labelKey: 'kindJp', slots: ['jp_id_card'] },
  kr: { labelKey: 'kindKr', slots: ['kr_id_card', 'support_doc', 'passport'] },
  intl: { labelKey: 'kindIntl', slots: ['support_doc', 'passport'] }
};

export const KIND_IDS = Object.keys(DOC_KINDS);
export const SLOT_IDS = Object.keys(SLOTS);

export function isKind(value) {
  return typeof value === 'string' && Object.hasOwn(DOC_KINDS, value);
}

export function isSlot(value) {
  return typeof value === 'string' && Object.hasOwn(SLOTS, value);
}

/** 종류가 요구하는 사진 자리 (모르는 종류면 빈 배열) */
export function requiredSlots(kind) {
  return isKind(kind) ? DOC_KINDS[kind].slots : [];
}
