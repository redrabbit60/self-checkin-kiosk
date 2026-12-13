import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { setSession } from '@/lib/auth';
import { hashPassword, verifyPassword } from '@/lib/password';
import { KIOSK_ROLE } from '@/lib/adminPaths';
import { writeAuditLogSafely } from '@/lib/audit';
import { checkRateLimit, resetRateLimit, getClientIp } from '@/lib/rateLimiter';
import { sanitizeText } from '@/lib/sanitize';

// 키오스크 전용 로그인. 권한이 kiosk 인 계정만 통과 (관리자 로그인 /api/auth/login 은 kiosk 를 받지 않음)
export async function POST(request) {
  const ip = getClientIp(request);
  const body = await request.json().catch(() => ({}));
  const username = sanitizeText(body?.username || '');
  const password = typeof body?.password === 'string' ? body.password.trim() : '';
  if (!username || !password) {
    return NextResponse.json({ success: false, error: 'missing_credentials' }, { status: 400 });
  }

  const rateLimitKey = `kiosk-login:${ip}:${username.toLowerCase()}`;
  const rateLimit = checkRateLimit({ key: rateLimitKey, limit: 5, windowMs: 10 * 60 * 1000 });
  if (!rateLimit.allowed) {
    return NextResponse.json({ success: false, error: 'rate_limited' }, { status: 429 });
  }

  const user = await db.user.findUnique({ where: { email: username } });
  const { valid, needsRehash } = user ? await verifyPassword(password, user.password) : { valid: false, needsRehash: false };
  if (!valid || user.role !== KIOSK_ROLE) {
    writeAuditLogSafely({
      actor: user ? { id: user.id, email: user.email } : { email: username },
      action: 'kiosk.login_failed',
      entityType: 'User',
      entityId: user?.id,
      after: { reason: !user ? 'unknown_user' : !valid ? 'wrong_password' : 'role_not_allowed' },
      ip
    });
    return NextResponse.json({ success: false, error: 'invalid_credentials' }, { status: 401 });
  }

  resetRateLimit(rateLimitKey);
  const updated = await db.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date(), ...(needsRehash ? { password: await hashPassword(password) } : {}) }
  });
  await setSession(updated);
  writeAuditLogSafely({
    actor: { id: updated.id, email: updated.email },
    action: 'kiosk.login',
    entityType: 'User',
    entityId: updated.id,
    ip
  });
  return NextResponse.json({ success: true });
}
