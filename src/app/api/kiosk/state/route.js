import { NextResponse } from 'next/server';
import { authorizeKioskApi, getSessionSecret } from '@/lib/auth';
import { loadCheckinView } from '@/lib/kiosk/service';
import { verifyCheckinToken } from '@/lib/kiosk/token';

// 토큰의 체크인이 지금 어느 단계인지와 확인 화면의 값 (토큰이 주소에 남지 않게 본문으로 받음)
export async function POST(request) {
  const { session, denied } = await authorizeKioskApi();
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const verified = verifyCheckinToken(body?.token, { userId: session.id, now: new Date(), secret: getSessionSecret() });
  if (!verified) return NextResponse.json({ success: false, error: 'invalid_token' }, { status: 401 });

  const view = await loadCheckinView(verified.checkinId);
  if (!view) return NextResponse.json({ success: false, error: 'not_found' }, { status: 404 });
  return NextResponse.json({ success: true, step: view.step, language: view.language, review: view.review });
}
