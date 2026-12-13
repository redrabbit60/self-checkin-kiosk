import { NextResponse } from 'next/server';
import { authorizeKioskApi, getSessionSecret } from '@/lib/auth';
import { db } from '@/lib/db';
import { getIdDocStore } from '@/lib/idDocStorage';
import { submitAgreement } from '@/lib/kiosk/idCardsFlow';
import { loadOpenCheckin } from '@/lib/kiosk/service';

export const dynamic = 'force-dynamic';

// 약관 동의와 서명 (token, accepted: true, signature: PNG data URL). 동의한 약관의 판은 서버가 정함
export async function POST(request) {
  const { session, denied } = await authorizeKioskApi();
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const found = await loadOpenCheckin({ token: body?.token, userId: session.id, secret: getSessionSecret() });
  if (found.error) return NextResponse.json({ success: false, error: found.error }, { status: found.status });

  try {
    const result = await submitAgreement({
      db,
      store: getIdDocStore(),
      checkin: found.checkin,
      accepted: body?.accepted,
      signature: body?.signature
    });
    if (!result.ok) return NextResponse.json({ success: false, error: result.error }, { status: result.status });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[kiosk] agree failed:', error.message);
    return NextResponse.json({ success: false, error: 'storage_failed' }, { status: 502 });
  }
}
