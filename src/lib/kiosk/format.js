// 키오스크 화면의 날짜·금액·전화번호 표시 (순수 함수)
import { MESSAGES } from './messages.js';

/** 'YYYY-MM-DD' + 'HH:MM' → 언어별 '12월 14일 10:00' */
export function formatDateTime(lang, date, time) {
  const match = /^\d{4}-(\d{2})-(\d{2})$/.exec(String(date || ''));
  if (!match) return '';
  const message = MESSAGES[lang] || MESSAGES.en;
  return message.dateTime(Number(match[1]), Number(match[2]), String(time || '').slice(0, 5));
}

export function formatJpy(amount) {
  return `¥${Math.round(Number(amount) || 0).toLocaleString('en-US')}`;
}

/** 입력 중인 전화번호를 3-4-4 자리로 띄어 읽기 쉽게 함 (보이는 모양만 바꿈) */
export function groupPhoneDigits(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return [digits.slice(0, 3), digits.slice(3, 7), digits.slice(7, 11), digits.slice(11)].filter(Boolean).join(' ');
}
