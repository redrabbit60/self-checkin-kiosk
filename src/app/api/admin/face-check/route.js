import { NextResponse } from 'next/server';
import { authorizeAdminApi } from '@/lib/auth';
import { MAX_IMAGE_BYTES, FACE_MATCH_THRESHOLD, compareIdToFace, readFaceCompareConfig } from '@/lib/faceCompare';

// 키오스크 본인 확인의 시험 화면에서만 부름 (admin 권한만). 사진은 저장하지 않고 비교 결과만 돌려줌
const FACE_CHECK_ROLES = ['admin'];

function decodeImage(value) {
  if (typeof value !== 'string') return null;
  const bytes = Buffer.from(value.replace(/^data:image\/[a-z]+;base64,/, ''), 'base64');
  if (bytes.length === 0 || bytes.length > MAX_IMAGE_BYTES) return null;
  return bytes;
}

export async function POST(request) {
  const { denied } = await authorizeAdminApi({ roles: FACE_CHECK_ROLES });
  if (denied) return denied;

  const config = readFaceCompareConfig();
  if (config.state === 'off') {
    return NextResponse.json({ outcome: 'not_configured', error: '얼굴 비교의 AWS 역할(FACE_COMPARE_ROLE_ARN)이 아직 없습니다.' }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const idImage = decodeImage(body?.idImage);
  const faceImage = decodeImage(body?.faceImage);
  if (!idImage || !faceImage) {
    return NextResponse.json({ error: '사진 2장(신분증·얼굴)이 필요합니다. 한 장에 5MB 까지입니다.' }, { status: 400 });
  }

  try {
    const result = await compareIdToFace({ idImage, faceImage, roleArn: config.roleArn });
    return NextResponse.json({ ...result, threshold: FACE_MATCH_THRESHOLD });
  } catch (err) {
    console.error('[face-check] CompareFaces 실패:', err?.name, err?.message);
    return NextResponse.json({ error: '얼굴 비교 중 오류가 발생했습니다.' }, { status: 502 });
  }
}
