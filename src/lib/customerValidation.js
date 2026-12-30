const HIRAGANA_REGEX = /[\u3041-\u3096]/g;
export const KATAKANA_NAME_REGEX = /^[\u30A1-\u30FC]+( [\u30A1-\u30FC]+)*$/;

function normalizeName(value) {
  return String(value || '').trim().replace(/\s+/g, ' ');
}

/** 후리가나: NFKC 로 반각 가타카나는 전각, 전각 공백은 반각으로 하고, 히라가나는 가타카나로 바꿔서 받음 (ｶﾞ → ガ, やまだ → ヤマダ) */
export function normalizeKana(value) {
  const text = String(value || '').normalize('NFKC').replace(HIRAGANA_REGEX, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0x60));
  return normalizeName(text);
}

function phoneDigits(value) {
  return String(value || '').normalize('NFKC').replace(/[^0-9]/g, '');
}

/** 표기(+82·+81·하이픈)가 달라도 같은 번호로 비교하기 위한 숫자 */
export function normalizePhoneForCompare(value) {
  let digits = phoneDigits(value);
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (/^8[12]/.test(digits)) {
    const national = digits.slice(2);
    return national.startsWith('0') ? national : `0${national}`;
  }
  return digits;
}

export const MAX_KANA_LENGTH = 40;

/** @returns {'required' | 'not_katakana' | 'too_long' | null} 걸린 이유 (정상이면 null) */
export function validateNameKana(value) {
  const kana = normalizeKana(value);
  if (!kana) return 'required';
  if (!KATAKANA_NAME_REGEX.test(kana)) return 'not_katakana';
  return Array.from(kana).length > MAX_KANA_LENGTH ? 'too_long' : null;
}
