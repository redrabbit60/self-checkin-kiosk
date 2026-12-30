// 로그인 세션과 API 의 권한 확인 (서버 전용)
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { KIOSK_ROLE, hasPortalAccess } from './adminPaths.js';
import { db } from './db.js';
import { decodeSession, encodeSession } from './session.js';

const COOKIE = 'kiosk_session';
const SESSION_TTL_MS = 90 * 24 * 60 * 60 * 1000;

/** 세션·체크인 토큰의 서명 키. 운영에서 설정하지 않으면 null (로그인할 수 없음) */
export function getSessionSecret() {
  return process.env.SESSION_SECRET || (process.env.NODE_ENV === 'production' ? null : 'local-dev-only-session-key');
}

export async function setSession(user) {
  const secret = getSessionSecret();
  if (!secret) throw new Error('SESSION_SECRET is not configured');
  (await cookies()).set(COOKIE, encodeSession(user, { now: new Date(), ttlMs: SESSION_TTL_MS, secret }), {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: SESSION_TTL_MS / 1000
  });
}

async function getSession() {
  const secret = getSessionSecret();
  const cookie = (await cookies()).get(COOKIE)?.value;
  return secret && cookie ? decodeSession(cookie, { now: new Date(), secret }) : null;
}

/** 키오스크 계정의 세션 (쿠키의 권한만 믿지 않고 DB 의 계정을 다시 확인). 아니면 null */
export async function requireKiosk() {
  const session = await getSession();
  if (session?.role !== KIOSK_ROLE) return null;
  const user = await db.user.findUnique({ where: { id: session.id } });
  return user?.role === KIOSK_ROLE ? { id: user.id, role: user.role } : null;
}

const deny = (status, error) => ({ session: null, denied: NextResponse.json({ success: false, error }, { status }) });

/**
 * /api/kiosk/* 의 첫 줄에서 부름
 *   const { session, denied } = await authorizeKioskApi();
 *   if (denied) return denied;
 */
export async function authorizeKioskApi() {
  const session = await requireKiosk();
  return session ? { session, denied: null } : deny(401, 'kiosk_login_required');
}

/** 관리 API. 이 견본에는 관리자 로그인 화면이 없어, 내 컴퓨터의 개발 서버에서만 통과시킴 */
export async function authorizeAdminApi({ roles } = {}) {
  const session = await getSession();
  if (hasPortalAccess(session, roles)) return { session, denied: null };
  if (process.env.NODE_ENV === 'development') return { session: { id: 0, role: 'admin' }, denied: null };
  return deny(403, 'forbidden');
}
