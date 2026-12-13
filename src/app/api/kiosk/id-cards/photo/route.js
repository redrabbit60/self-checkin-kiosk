import { NextResponse } from 'next/server';
import { authorizeKioskApi, getSessionSecret } from '@/lib/auth';
import { getIdDocStore } from '@/lib/idDocStorage';
import { uploadPhoto } from '@/lib/kiosk/idCardsFlow';
import { loadOpenCheckin } from '@/lib/kiosk/service';
import { MAX_PHOTO_BYTES } from '@/lib/kiosk/uploadRules';

export const dynamic = 'force-dynamic';

// 신분증·여권 사진 1장 (multipart: token, slot, guestIndex, file). 비공개 버킷에 저장하고 사진 ID(파일 이름)만 돌려줌
export async function POST(request) {
  const { session, denied } = await authorizeKioskApi();
  if (denied) return denied;

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!file || typeof file === 'string') return NextResponse.json({ success: false, error: 'file_required' }, { status: 400 });
  if (file.size > MAX_PHOTO_BYTES) return NextResponse.json({ success: false, error: 'file_too_large' }, { status: 413 });

  const found = await loadOpenCheckin({ token: form.get('token'), userId: session.id, secret: getSessionSecret() });
  if (found.error) return NextResponse.json({ success: false, error: found.error }, { status: found.status });

  try {
    const result = await uploadPhoto({
      store: getIdDocStore(),
      checkin: found.checkin,
      slot: form.get('slot'),
      guestIndex: Number(form.get('guestIndex')),
      bytes: new Uint8Array(await file.arrayBuffer())
    });
    if (!result.ok) return NextResponse.json({ success: false, error: result.error }, { status: result.status });
    return NextResponse.json({ success: true, photoId: result.photoId });
  } catch (error) {
    console.error('[kiosk] photo upload failed:', error.message);
    return NextResponse.json({ success: false, error: 'storage_failed' }, { status: 502 });
  }
}
