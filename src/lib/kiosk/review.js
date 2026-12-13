// 키오스크의 '예약 내용 확인' 화면에 보내는 값 (순수 함수: 서버·테스트 공용)
// 화면에는 이 모양만 보냄: 이메일·전화번호는 가린 값만, 여권 영문명·예약번호·이름은 보내지 않음
import { maskEmail, maskPhone } from '../pii.js';
import { OPTION_NAMES } from './extraNames.js';

function parseJson(value) {
  if (value && typeof value === 'object') return value;
  try {
    return JSON.parse(value || '{}');
  } catch {
    return {};
  }
}

// 예약의 용품 수량 (일반 용품 JSON 이 비어 있으면 예전 형식의 옵션 열)
function extraQuantities(booking) {
  const quantities = {};
  for (const [key, raw] of Object.entries(parseJson(booking.extrasJson))) {
    const qty = parseInt(raw, 10) || 0;
    if (qty > 0) quantities[key] = qty;
  }
  if (Object.keys(quantities).length > 0) return quantities;
  if ((booking.optionProjector || 0) > 0) quantities.projector = booking.optionProjector;
  if ((booking.optionWhiteboard || 0) > 0) quantities.whiteboard = booking.optionWhiteboard;
  if ((booking.optionMicrophone || 0) > 0) quantities.microphone = booking.optionMicrophone;
  return quantities;
}

// 옵션 이름: 한국어·일본어는 관리 화면에서 고친 이름(옵션 마스터), 영어는 아래 표 → 없으면 일본어 이름 → 키
function optionName(key, lang, master) {
  const row = master.find((o) => o.key === key);
  if (lang === 'ko') return row?.nameKr || OPTION_NAMES.ko[key] || key;
  if (lang === 'ja') return row?.nameJp || OPTION_NAMES.ja[key] || row?.nameKr || key;
  return OPTION_NAMES.en[key] || row?.nameJp || row?.nameKr || key;
}

function spaceName(space, lang) {
  if (!space) return '';
  const byLang = { ko: space.nameKr, ja: space.nameJp, en: space.nameEn }[lang];
  return byLang || space.modelName || space.nameKr || space.nameJp || '';
}

/**
 * @param {{booking: object, space: object|null, optionsMaster: Array<{key: string, nameKr?: string, nameJp?: string}>, lang: 'ko'|'ja'|'en'}} input
 */
export function buildReview({ booking, space, optionsMaster = [], lang }) {
  const planKey = booking.planType || 'basic';
  const options = Object.entries(extraQuantities(booking)).map(([key, qty]) => ({
    key,
    name: optionName(key, lang, optionsMaster),
    qty
  }));
  return {
    spaceName: spaceName(space, lang),
    startDate: booking.startDate,
    startTime: booking.startTime,
    endDate: booking.endDate,
    endTime: booking.endTime,
    options,
    plan: { key: planKey, name: optionName(planKey, lang, optionsMaster) },
    totalPriceJpy: booking.totalPriceJpy,
    maskedEmail: maskEmail(booking.userEmail),
    maskedPhone: maskPhone(booking.phone)
  };
}
