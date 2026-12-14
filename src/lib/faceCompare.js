import { CompareFacesCommand, RekognitionClient } from '@aws-sdk/client-rekognition';

// 키오스크의 본인 확인 시험: 신분증(여권 등)의 사진과 카메라의 얼굴을 AWS Rekognition(도쿄)으로 비교함
// 사진은 비교에만 쓰고 저장하지 않음. 키는 rekognition:CompareFaces 만 허용한 IAM 사용자의 것
export const FACE_COMPARE_REGION = 'ap-northeast-1';
export const FACE_MATCH_THRESHOLD = 90;
// Rekognition 은 이미지 1장에 5MB 까지 받음
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const ENV_NAMES = ['FACE_COMPARE_ACCESS_KEY_ID', 'FACE_COMPARE_SECRET_ACCESS_KEY'];

/**
 * @returns {{ state: 'off' } | { state: 'ready', credentials: { accessKeyId: string, secretAccessKey: string } }}
 */
export function readFaceCompareConfig(env = process.env) {
  const [accessKeyId, secretAccessKey] = ENV_NAMES.map((name) => String(env[name] || '').trim());
  if (!accessKeyId || !secretAccessKey) return { state: 'off' };
  return { state: 'ready', credentials: { accessKeyId, secretAccessKey } };
}

/**
 * CompareFaces 의 응답을 화면에 보일 결과로 바꿈. 얼굴(source)은 가장 큰 얼굴 1개, 신분증(target)은 얼굴이 여럿일 수 있음(여권의 작은 사진)
 * @param {{ SourceImageFace?: object, FaceMatches?: { Similarity?: number }[], UnmatchedFaces?: object[] }} response
 * @returns {{ outcome: 'match' | 'no_match' | 'no_face', similarity: number | null }}
 */
export function faceCompareOutcome(response, threshold = FACE_MATCH_THRESHOLD) {
  const matches = response.FaceMatches || [];
  const unmatched = response.UnmatchedFaces || [];
  if (matches.length === 0 && unmatched.length === 0) return { outcome: 'no_face', similarity: null };
  const similarity = matches.reduce((best, match) => Math.max(best, match.Similarity || 0), 0);
  return { outcome: similarity >= threshold ? 'match' : 'no_match', similarity: Math.round(similarity * 10) / 10 };
}

/**
 * @param {{ idImage: Uint8Array, faceImage: Uint8Array, credentials: { accessKeyId: string, secretAccessKey: string } }} input
 * @returns {Promise<{ outcome: 'match' | 'no_match' | 'no_face' | 'bad_image', similarity: number | null }>}
 */
export async function compareIdToFace({ idImage, faceImage, credentials }, client = new RekognitionClient({ region: FACE_COMPARE_REGION, credentials })) {
  try {
    const response = await client.send(new CompareFacesCommand({
      SourceImage: { Bytes: faceImage },
      TargetImage: { Bytes: idImage },
      // 기준 아래의 비슷한 얼굴도 받아서, 몇 % 였는지 화면에 보임
      SimilarityThreshold: 0
    }));
    return faceCompareOutcome(response);
  } catch (err) {
    // 얼굴 사진이나 신분증 어느 쪽에서든 얼굴을 찾지 못하면 InvalidParameterException (어느 쪽인지는 알려 주지 않음)
    if (err?.name === 'InvalidParameterException') return { outcome: 'no_face', similarity: null };
    if (err?.name === 'InvalidImageFormatException' || err?.name === 'ImageTooLargeException') return { outcome: 'bad_image', similarity: null };
    throw err;
  }
}
