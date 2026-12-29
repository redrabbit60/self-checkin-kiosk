// 키오스크에서 동의받는 약관의 판과 파일. 판은 동의 기록의 termsVersion 에 들어감
// 두 PDF 는 같은 약관의 일본어 원문과 한국어 번역. PDF 를 바꾸면 판도 바꿔야 함 (terms.test.mjs 가 확인)
import { termsPdfHrefFor } from '../siteFeatures.js';

const JAPANESE = { version: 'terms-ja-v1', pdf: termsPdfHrefFor('jp') };
const KOREAN = { version: 'terms-ko-v1', pdf: termsPdfHrefFor('kr') };

/** 화면 언어에 맞는 약관. 영어판은 없으므로 일본어 원문을 보여 줌 */
export const termsFor = (language) => (language === 'ko' ? KOREAN : JAPANESE);
