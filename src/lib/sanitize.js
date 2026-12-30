/**
 * 사용자 입력값 정제 및 XSS(Cross-Site Scripting) 방어 유틸리티
 */

// 악성 스크립트 및 위험 태그 정규식
const DANGEROUS_TAGS_REGEX = /<\s*\/?\s*(script|iframe|object|embed|applet|meta|link|style|base|svg|form|input|button)[\s\S]*?>/gi;
// 값은 브라우저가 속성값을 읽는 규칙대로: "…" / '…' / 따옴표 없으면 공백이나 > 앞까지 (onerror=alert(1) 처럼 따옴표 없이도 실행되므로)
const INLINE_EVENT_HANDLERS_REGEX = /\bon\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;
const JAVASCRIPT_PROTOCOL_REGEX = /javascript\s*:\s*[\s\S]*?/gi;

/**
 * 텍스트 내 악성 HTML 및 JS 인젝션 패턴 제거/치환
 * @param {string} input
 * @returns {string}
 */
export function sanitizeText(input) {
  if (typeof input !== 'string') return input;
  
  return input
    .replace(DANGEROUS_TAGS_REGEX, '')
    .replace(INLINE_EVENT_HANDLERS_REGEX, '')
    .replace(JAVASCRIPT_PROTOCOL_REGEX, '')
    .trim();
}

