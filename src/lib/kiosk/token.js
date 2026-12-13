// 체크인 토큰: 키오스크 화면이 '이 체크인을 이어서 한다'는 것을 서버에 알리는 불투명한 값 (순수 함수: 서버·테스트 공용)
// 예약 ID·예약번호는 화면에 내려가지 않고, 이 토큰만 오감. 내용은 { 체크인 ID, 키오스크 계정 ID, 만료 }이고 HMAC 서명.
// - 서명 키는 세션 서명 키에서 용도를 붙여 따로 만든 값이라, 세션 쿠키와 서로 바꿔 쓸 수 없음
// - 키오스크 계정 ID 가 들어 있어, 다른 계정(다른 키오스크)이 받은 토큰은 쓸 수 없음
import crypto from 'node:crypto';

export const TOKEN_TTL_MS = 30 * 60 * 1000;
const PURPOSE = 'kiosk-checkin-token:v1';

function sign(payload, secret) {
  const key = crypto.createHmac('sha256', secret).update(PURPOSE).digest();
  return crypto.createHmac('sha256', key).update(payload).digest('base64url');
}

export function createCheckinToken({ checkinId, userId, now, secret }) {
  const payload = Buffer.from(JSON.stringify({ c: checkinId, u: userId, e: now.getTime() + TOKEN_TTL_MS })).toString('base64url');
  return `${payload}.${sign(payload, secret)}`;
}

/**
 * @returns {{checkinId: number}|null} 서명이 틀렸거나 만료됐거나 다른 키오스크 계정의 토큰이면 null
 */
export function verifyCheckinToken(token, { userId, now, secret }) {
  if (typeof token !== 'string' || !secret) return null;
  const dot = token.indexOf('.');
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const given = Buffer.from(token.slice(dot + 1));
  const expected = Buffer.from(sign(payload, secret));
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (data.u !== userId || !Number.isInteger(data.c) || !(data.e > now.getTime())) return null;
    return { checkinId: data.c };
  } catch {
    return null;
  }
}
