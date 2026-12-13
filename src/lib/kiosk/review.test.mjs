import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildReview } from './review.js';

const booking = {
  id: 7,
  bookingNumber: 'RSV-0001',
  userName: '김민준',
  userEmail: 'minjun.kim@example.com',
  passportName: 'KIM MINJUN',
  phone: '01012345678',
  startDate: '2026-12-14', startTime: '10:00', endDate: '2026-12-17', endTime: '18:00',
  extrasJson: '{"projector":1,"hdmi_cable":0}',
  planType: 'standard',
  totalPriceJpy: 45600
};
const space = { modelName: 'Studio A', nameKr: '스튜디오 A', nameJp: 'スタジオ A', nameEn: 'Studio A' };
const master = [
  { key: 'standard', nameKr: '스탠다드 (안심)', nameJp: 'スタンダード（安心）' },
  { key: 'projector', nameKr: '프로젝터 (이동식)', nameJp: 'プロジェクター' }
];

test('화면에 보내는 값', () => {
  const review = buildReview({ booking, space, optionsMaster: master, lang: 'ko' });
  assert.deepEqual(review, {
    spaceName: '스튜디오 A',
    startDate: '2026-12-14', startTime: '10:00', endDate: '2026-12-17', endTime: '18:00',
    options: [{ key: 'projector', name: '프로젝터 (이동식)', qty: 1 }],
    plan: { key: 'standard', name: '스탠다드 (안심)' },
    totalPriceJpy: 45600,
    maskedEmail: 'm***@example.com',
    maskedPhone: '010****5678'
  });
});

test('이메일·전화·여권 영문명·예약번호 원본은 어떤 값에도 들어 있지 않음', () => {
  const json = JSON.stringify(buildReview({ booking, space, optionsMaster: master, lang: 'ja' }));
  for (const secret of ['minjun.kim', '01012345678', '1234', 'KIM', 'MINJUN', 'RSV-0001', '김민준']) {
    assert.equal(json.includes(secret), false, secret);
  }
});

test('언어별 공간·옵션 이름', () => {
  assert.equal(buildReview({ booking, space, optionsMaster: master, lang: 'ja' }).spaceName, 'スタジオ A');
  assert.equal(buildReview({ booking, space, optionsMaster: master, lang: 'en' }).spaceName, 'Studio A');
  assert.equal(buildReview({ booking, space, optionsMaster: master, lang: 'ja' }).plan.name, 'スタンダード（安心）');
  assert.equal(buildReview({ booking, space, optionsMaster: master, lang: 'en' }).plan.name, 'Standard plan');
  assert.equal(buildReview({ booking, space: { modelName: 'X' }, optionsMaster: [], lang: 'en' }).spaceName, 'X');
});

test('용품 JSON 이 비어 있으면 예전 옵션 열을 씀, 수량 0 은 뺌', () => {
  const legacy = { ...booking, extrasJson: '{}', optionProjector: 0, optionWhiteboard: 2, optionMicrophone: 0 };
  assert.deepEqual(buildReview({ booking: legacy, space, optionsMaster: [], lang: 'ko' }).options, [{ key: 'whiteboard', name: '화이트보드', qty: 2 }]);
  assert.deepEqual(buildReview({ booking: { ...legacy, optionWhiteboard: 0 }, space, optionsMaster: [], lang: 'ko' }).options, []);
});

test('깨진 용품 JSON 도 화면이 죽지 않음', () => {
  assert.deepEqual(buildReview({ booking: { ...booking, extrasJson: '{broken' }, space, optionsMaster: [], lang: 'ko' }).options, []);
});
