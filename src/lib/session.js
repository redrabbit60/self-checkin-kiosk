// 세션 쿠키의 내용: base64url(JSON).HMAC-SHA256 (순수 함수: 서버·테스트 공용)
import crypto from 'node:crypto';

const sign = (payload, secret) => crypto.createHmac('sha256', secret).update(payload).digest('base64url');

export function encodeSession({ id, role }, { now, ttlMs, secret }) {
  const payload = Buffer.from(JSON.stringify({ id, role, expiresAt: now.getTime() + ttlMs })).toString('base64url');
  return `${payload}.${sign(payload, secret)}`;
}

/** @returns {{id: number, role: string} | null} 서명이 틀렸거나 만료됐으면 null */
export function decodeSession(cookie, { now, secret }) {
  const [payload, signature, ...rest] = String(cookie || '').split('.');
  if (!payload || !signature || rest.length > 0) return null;
  const given = Buffer.from(signature);
  const expected = Buffer.from(sign(payload, secret));
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return null;
  const { id, role, expiresAt } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  return expiresAt > now.getTime() ? { id, role } : null;
}
