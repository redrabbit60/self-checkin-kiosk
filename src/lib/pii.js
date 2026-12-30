export const PII_MASK = '***';

function isBlank(value) {
  return value === null || value === undefined || String(value).trim() === '';
}

// 전화번호: 앞 3자리와 끝 4자리만 (010-1234-5678 → 010-****-5678). 숫자·기호 외의 글자는 모두 가림
export function maskPhone(value) {
  if (isBlank(value)) return value;
  const text = String(value).replace(/[^\d\s+\-().]/g, '*');
  const digitCount = (text.match(/\d/g) || []).length;
  if (digitCount === 0) return text;
  const keepHead = digitCount >= 10 ? 3 : 0;
  const keepTail = digitCount >= 7 ? 4 : 0;
  let index = 0;
  return text.replace(/\d/g, (digit) => {
    const i = index++;
    return i < keepHead || i >= digitCount - keepTail ? digit : '*';
  });
}

// 이메일: 아이디의 첫 글자와 도메인만 (abcd@example.com → a***@example.com)
export function maskEmail(value) {
  if (isBlank(value)) return value;
  const text = String(value).trim();
  const at = text.lastIndexOf('@');
  if (at <= 0) return PII_MASK;
  return `${Array.from(text)[0]}${PII_MASK}@${text.slice(at + 1)}`;
}
