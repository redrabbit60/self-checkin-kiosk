import { NextResponse } from 'next/server';
import { authorizeKioskApi } from '@/lib/auth';
import { getLockState, lookupByPhone, recordAttempt } from '@/lib/kiosk/service';
import { isUsablePhone } from '@/lib/kiosk/lookup';

// 전화번호로 오늘·내일 시작하는 예약이 몇 건인지와, 본인 확인에 영문 성과 후리가나 중 무엇을 물을지만 알려 줌 (예약번호·ID·이름은 돌려주지 않음)
export async function POST(request) {
  const { session, denied } = await authorizeKioskApi();
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const phone = typeof body?.phone === 'string' ? body.phone : '';
  const now = new Date();

  const lock = await getLockState(session.id, now);
  if (lock.locked) {
    return NextResponse.json({ success: false, error: 'locked', retryAfterSec: Math.ceil(lock.retryAfterMs / 1000) }, { status: 429 });
  }

  const { count, nameKind } = isUsablePhone(phone) ? await lookupByPhone(phone, now) : { count: 0, nameKind: null };
  await recordAttempt(session.id, count > 0, now);
  return NextResponse.json({ success: true, count, nameKind });
}
