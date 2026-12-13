// 키오스크로 올라오는 파일의 크기·종류 규칙 (순수 함수: 서버·화면·테스트 공용)
// 서버는 파일에 붙은 종류(Content-Type)를 믿지 않고 첫 바이트로 종류를 판정함
// Vercel 의 함수 요청 본문 한도(4.5MB)보다 작게. 화면이 2000px JPEG 로 줄여 올리므로 보통 0.3~1MB
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
export const MAX_SIGNATURE_BYTES = 512 * 1024;
// 체크인 폴더에 올려 둘 수 있는 파일 수 (이용자 4명 × 사진 3장 + 서명, 다시 찍기로 늘어난 파일을 담을 여유)
export const MAX_FILES_PER_CHECKIN = 40;

const SIGNATURES = [
  { bytes: [0xff, 0xd8, 0xff], contentType: 'image/jpeg', ext: 'jpg' },
  { bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], contentType: 'image/png', ext: 'png' }
];

/** 첫 바이트로 본 이미지 종류. JPEG·PNG·WebP 만 (그 밖은 null) */
export function sniffImageType(bytes) {
  for (const sig of SIGNATURES) {
    if (sig.bytes.every((value, i) => bytes[i] === value)) return { contentType: sig.contentType, ext: sig.ext };
  }
  const isRiff = [0x52, 0x49, 0x46, 0x46].every((value, i) => bytes[i] === value);
  const isWebp = [0x57, 0x45, 0x42, 0x50].every((value, i) => bytes[8 + i] === value);
  return isRiff && isWebp ? { contentType: 'image/webp', ext: 'webp' } : null;
}

const PNG_DATA_URL_PREFIX = 'data:image/png;base64,';

/** 서명의 PNG data URL → 바이트 (PNG 가 아니거나 비었거나 너무 크면 null) */
export function parsePngDataUrl(value) {
  if (typeof value !== 'string' || !value.startsWith(PNG_DATA_URL_PREFIX)) return null;
  if (value.length > MAX_SIGNATURE_BYTES * 2) return null;
  const bytes = Buffer.from(value.slice(PNG_DATA_URL_PREFIX.length), 'base64');
  if (bytes.length === 0 || bytes.length > MAX_SIGNATURE_BYTES) return null;
  return sniffImageType(bytes)?.ext === 'png' ? bytes : null;
}
