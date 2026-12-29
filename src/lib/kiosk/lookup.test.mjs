import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findCandidates, isUsablePhone, lookupDates, matchSurname, nameKindOf } from './lookup.js';

// 2026-12-14 08:30 JST = 2026-12-13 23:30 UTC
const NOW = new Date('2026-12-13T23:30:00Z');

const booking = (over) => ({ id: 1, phone: '010-1234-5678', passportName: 'KIM MINJUN', status: '예약완료', startDate: '2026-12-14', startTime: '10:00', ...over });

test('오늘·내일은 일본 시간 기준 (UTC 로는 아직 전날 밤)', () => {
  assert.deepEqual(lookupDates(NOW), { today: '2026-12-14', tomorrow: '2026-12-15' });
  assert.deepEqual(lookupDates(new Date('2026-12-31T16:00:00Z')), { today: '2027-01-01', tomorrow: '2027-01-02' });
});

test('전화번호가 같고 예약완료·이용중(시작 시각 뒤에 온 손님)이며 시작이 오늘·내일인 예약만', () => {
  const bookings = [
    booking({ id: 1 }),
    booking({ id: 2, startDate: '2026-12-15' }),
    booking({ id: 3, startDate: '2026-12-16' }),
    booking({ id: 4, startDate: '2026-12-13' }),
    booking({ id: 5, status: '이용중' }),
    booking({ id: 6, status: '취소' }),
    booking({ id: 7, phone: '010-9999-0000' })
  ];
  assert.deepEqual(findCandidates(bookings, { phone: '01012345678', now: NOW }).map((b) => b.id), [1, 5, 2]);
});

test('전화번호 표기가 달라도 같게 봄 (+82·하이픈)', () => {
  const bookings = [booking({ phone: '+82 10-1234-5678' })];
  assert.equal(findCandidates(bookings, { phone: '010 1234 5678', now: NOW }).length, 1);
});

test('후보는 시작 일시순', () => {
  const bookings = [booking({ id: 1, startDate: '2026-12-15' }), booking({ id: 2, startTime: '15:00' }), booking({ id: 3, startTime: '09:00' })];
  assert.deepEqual(findCandidates(bookings, { phone: '01012345678', now: NOW }).map((b) => b.id), [3, 2, 1]);
});

test('숫자가 너무 적은 입력은 아무 예약과도 맞추지 않음', () => {
  assert.equal(isUsablePhone('1234567'), false);
  assert.equal(isUsablePhone(''), false);
  assert.equal(isUsablePhone('01012345678'), true);
  assert.deepEqual(findCandidates([booking({ phone: '' })], { phone: '', now: NOW }), []);
  assert.deepEqual(findCandidates([booking({ phone: '1234567' })], { phone: '1234567', now: NOW }), []);
});

test('한 사람이 두 건을 예약하면, 체크인이 끝난 예약은 뒤로 가서 두 번째 예약으로 이어짐', () => {
  const completed = { completedAt: new Date('2026-12-14T01:00:00Z') };
  const bookings = [
    booking({ id: 1, startTime: '10:00', status: '이용중', checkin: completed }),
    booking({ id: 2, startTime: '14:00', checkin: null }),
    booking({ id: 3, startTime: '12:00', checkin: { completedAt: null } })
  ];
  assert.deepEqual(findCandidates(bookings, { phone: '01012345678', now: NOW }).map((b) => b.id), [3, 2, 1]);
});

test('영문명을 띄어 쓰지 않은 예약은 앞에서 2글자 이상 맞을 때', () => {
  const joined = [booking({ passportName: 'kimminjun' })];
  for (const surname of ['KIM', 'kim', 'KIMMINJUN']) assert.equal(matchSurname(joined, surname).length, 1, surname);
  for (const surname of ['K', 'MINJUN', 'LEE', '']) assert.equal(matchSurname(joined, surname).length, 0, surname);
});

test('성 확인: 대소문자·공백은 무시하고, 여러 건이면 성이 맞는 건만', () => {
  const candidates = [booking({ id: 1, passportName: 'KIM MINJUN' }), booking({ id: 2, passportName: 'LEE SOYEON' }), booking({ id: 3, passportName: 'KIM JIHO' })];
  assert.deepEqual(matchSurname(candidates, ' lee ').map((b) => b.id), [2]);
  assert.deepEqual(matchSurname(candidates, 'Kim').map((b) => b.id), [1, 3]);
  assert.deepEqual(matchSurname(candidates, 'PARK'), []);
});

test('이름(성 아님)이나 일부만 쳐서는 맞지 않음, 빈 성은 어느 것과도 맞지 않음', () => {
  const candidates = [booking({ passportName: 'KIM MINJUN' })];
  assert.deepEqual(matchSurname(candidates, 'MINJUN'), []);
  assert.deepEqual(matchSurname(candidates, 'KI'), []);
  assert.deepEqual(matchSurname(candidates, '   '), []);
  for (const passportName of ['', undefined]) assert.deepEqual(matchSurname([booking({ passportName })], ''), []);
});

const jpBooking = (over) => booking({ site: 'jp', phone: '090-1234-5678', passportName: '', nameKana: 'ヤマダ タロウ', ...over });

test('일본 사이트의 예약은 후리가나의 성으로 확인 (히라가나·반각도 같게 봄)', () => {
  assert.equal(nameKindOf(jpBooking()), 'kana');
  for (const surname of ['ヤマダ', 'やまだ', 'ﾔﾏﾀﾞ', ' ヤマダ ']) assert.equal(matchSurname([jpBooking()], surname).length, 1, surname);
  for (const surname of ['タロウ', 'ヤマ', 'ヤマダ タロウ', 'YAMADA', '', ' ']) assert.equal(matchSurname([jpBooking()], surname).length, 0, surname);
});

test('후리가나에 띄어쓰기가 없으면 앞에서 2글자 이상 맞을 때만', () => {
  const joined = [jpBooking({ nameKana: 'ヤマダタロウ' })];
  assert.equal(matchSurname(joined, 'ヤマダ').length, 1);
  assert.equal(matchSurname(joined, 'ヤマダタロウ').length, 1);
  assert.equal(matchSurname(joined, 'ヤ').length, 0);
  assert.equal(matchSurname(joined, 'タロウ').length, 0);
  assert.equal(matchSurname(joined, '').length, 0);
});

test('한국 사이트의 예약과 후리가나가 없는 일본 예약은 영문 성으로 확인', () => {
  assert.equal(nameKindOf(booking({ site: 'kr', nameKana: 'ヤマダ タロウ' })), 'latin');
  assert.equal(nameKindOf(jpBooking({ nameKana: null })), 'latin');
  assert.equal(matchSurname([jpBooking({ nameKana: null })], '').length, 0);
});
