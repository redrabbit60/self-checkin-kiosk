// 키오스크 화면의 날짜·금액 표시 (순수 함수)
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
