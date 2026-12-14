// 키오스크 본인 확인 시험: Rekognition 의 응답·오류를 화면의 결과로 바꾸는지, 가짜 클라이언트로 확인
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareIdToFace, faceCompareOutcome, readFaceCompareConfig } from './faceCompare.js';

const ID = new Uint8Array([1]);
const FACE = new Uint8Array([2]);
const CREDENTIALS = { accessKeyId: 'AKIA_TEST', secretAccessKey: 'secret' };

function fakeClient(reply) {
  const sent = [];
  return {
    sent,
    async send(command) {
      sent.push(command.input);
      if (reply instanceof Error) throw reply;
      return reply;
    }
  };
}

function awsError(name) {
  const err = new Error(name);
  err.name = name;
  return err;
}

test('키가 둘 다 있어야 켜짐', () => {
  assert.deepEqual(readFaceCompareConfig({}), { state: 'off' });
  assert.deepEqual(readFaceCompareConfig({ FACE_COMPARE_ACCESS_KEY_ID: 'AKIA_TEST' }), { state: 'off' });
  assert.deepEqual(
    readFaceCompareConfig({ FACE_COMPARE_ACCESS_KEY_ID: ' AKIA_TEST ', FACE_COMPARE_SECRET_ACCESS_KEY: 'secret' }),
    { state: 'ready', credentials: CREDENTIALS }
  );
});

test('기준(90%) 이상이면 일치, 아래면 불일치. 여권처럼 얼굴이 여럿이면 가장 닮은 얼굴로 판단', () => {
  assert.deepEqual(faceCompareOutcome({ FaceMatches: [{ Similarity: 99.123 }] }), { outcome: 'match', similarity: 99.1 });
  assert.deepEqual(faceCompareOutcome({ FaceMatches: [{ Similarity: 90 }] }), { outcome: 'match', similarity: 90 });
  assert.deepEqual(faceCompareOutcome({ FaceMatches: [{ Similarity: 89.9 }] }), { outcome: 'no_match', similarity: 89.9 });
  assert.deepEqual(faceCompareOutcome({ FaceMatches: [{ Similarity: 40 }, { Similarity: 97 }] }), { outcome: 'match', similarity: 97 });
  assert.deepEqual(faceCompareOutcome({ FaceMatches: [], UnmatchedFaces: [{}] }), { outcome: 'no_match', similarity: 0 });
  assert.deepEqual(faceCompareOutcome({ FaceMatches: [], UnmatchedFaces: [] }), { outcome: 'no_face', similarity: null });
});

test('얼굴 사진을 기준(source), 신분증을 대상(target)으로 보내고 닮은 정도는 모두 받음', async () => {
  const client = fakeClient({ FaceMatches: [{ Similarity: 98 }] });
  assert.deepEqual(await compareIdToFace({ idImage: ID, faceImage: FACE, credentials: CREDENTIALS }, client), { outcome: 'match', similarity: 98 });
  assert.deepEqual(client.sent, [{ SourceImage: { Bytes: FACE }, TargetImage: { Bytes: ID }, SimilarityThreshold: 0 }]);
});

test('얼굴을 못 찾거나 사진을 못 읽으면 다시 찍게 하고, 그 밖의 오류는 그대로 던짐', async () => {
  const run = (err) => compareIdToFace({ idImage: ID, faceImage: FACE, credentials: CREDENTIALS }, fakeClient(err));
  assert.deepEqual(await run(awsError('InvalidParameterException')), { outcome: 'no_face', similarity: null });
  assert.deepEqual(await run(awsError('InvalidImageFormatException')), { outcome: 'bad_image', similarity: null });
  assert.deepEqual(await run(awsError('ImageTooLargeException')), { outcome: 'bad_image', similarity: null });
  await assert.rejects(run(awsError('AccessDeniedException')), { name: 'AccessDeniedException' });
});
