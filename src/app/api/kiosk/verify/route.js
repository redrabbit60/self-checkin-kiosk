import { NextResponse } from 'next/server';
import { authorizeKioskApi, getSessionSecret } from '@/lib/auth';
import { findOwnBooking, getLockState, loadCheckinView, recordAttempt, startCheckin } from '@/lib/kiosk/service';
import { LANGUAGES } from '@/lib/kiosk/messages';
import { createCheckinToken } from '@/lib/kiosk/token';

// 전화번호 + 성(한국 사이트의 예약은 여권 영문 성, 일본 사이트의 예약은 후리가나)이 맞으면 체크인(예약당 1건)을 시작하고, 확인 화면의 값과 이 체크인용 토큰을 돌려줌
export async function POST(request) {
  const { session, denied } = await authorizeKioskApi();
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const phone = typeof body?.phone === 'string' ? body.phone : '';
  const surname = typeof body?.surname === 'string' ? body.surname : '';
  const language = LANGUAGES.includes(body?.language) ? body.language : 'ko';
  const secret = getSessionSecret();
  if (!secret) return NextResponse.json({ success: false, error: 'server_not_configured' }, { status: 500 });
  const now = new Date();

  const lock = await getLockState(session.id, now);
  if (lock.locked) {
    return NextResponse.json({ success: false, error: 'locked', retryAfterSec: Math.ceil(lock.retryAfterMs / 1000) }, { status: 429 });
  }

  const bookingId = await findOwnBooking(phone, surname, now);
  await recordAttempt(session.id, bookingId !== null, now);
  if (bookingId === null) {
    return NextResponse.json({ success: false, error: 'not_found' }, { status: 404 });
  }

  const checkin = await startCheckin(bookingId, language);
  const view = await loadCheckinView(checkin.id);
  const token = createCheckinToken({ checkinId: checkin.id, userId: session.id, now, secret });
  return NextResponse.json({ success: true, token, step: view.step, review: view.review });
}
