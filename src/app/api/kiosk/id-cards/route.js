import { NextResponse } from 'next/server';
import { authorizeKioskApi, getSessionSecret } from '@/lib/auth';
import { db } from '@/lib/db';
import { getIdDocStore } from '@/lib/idDocStorage';
import { submitIdCards } from '@/lib/kiosk/idCardsFlow';
import { loadOpenCheckin } from '@/lib/kiosk/service';

export const dynamic = 'force-dynamic';

// 이용하는 사람 목록 (token, guests[{ name, kind, photos: { 자리: 사진 ID } }]). 모든 자리의 사진이 이 체크인의 것이어야 저장됨
export async function POST(request) {
  const { session, denied } = await authorizeKioskApi();
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const found = await loadOpenCheckin({ token: body?.token, userId: session.id, secret: getSessionSecret() });
  if (found.error) return NextResponse.json({ success: false, error: found.error }, { status: found.status });

  try {
    const result = await submitIdCards({ db, store: getIdDocStore(), checkin: found.checkin, guests: body?.guests });
    if (!result.ok) return NextResponse.json({ success: false, error: result.error }, { status: result.status });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[kiosk] id-cards failed:', error.message);
    return NextResponse.json({ success: false, error: 'storage_failed' }, { status: 502 });
  }
}
