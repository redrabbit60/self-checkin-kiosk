import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays, baseName, hasPhotos, isPhotoPurgeDue, jstDateString, maskGuests, namesToRemove, orphanFolderIds, selectPhotoPurgeTargets, stripPhotos
} from './retention.js';

const guests = JSON.stringify([
  { name: 'HONG GILDONG', kind: 'kr', idNumber: '123456789012', photos: { kr_id_card: 'a.jpg', passport: 'b.jpg' } },
  { name: 'KIM', kind: 'jp', idNumber: null, photos: { jp_id_card: 'c.jpg' } }
]);

test('JST 날짜: UTC 15:00 부터 다음 날', () => {
  assert.equal(jstDateString(new Date('2026-12-14T14:59:59Z')), '2026-12-14');
  assert.equal(jstDateString(new Date('2026-12-14T15:00:00Z')), '2026-12-15');
});

test('날짜 더하기: 달·해를 넘어도 맞음', () => {
  assert.equal(addDays('2026-01-01', 30), '2026-01-31');
  assert.equal(addDays('2026-12-20', 30), '2027-01-19');
  assert.equal(addDays('2028-02-01', 29), '2028-03-01');
});

test('사진은 종료일로부터 30일째(JST)부터 지움: 29일째는 아직', () => {
  assert.equal(isPhotoPurgeDue('2026-01-01', '2026-01-30'), false);
  assert.equal(isPhotoPurgeDue('2026-01-01', '2026-01-31'), true);
  assert.equal(isPhotoPurgeDue('2026-01-01', '2026-03-01'), true);
  // 종료일의 밤 23:59(JST) 에 끝난 예약도 종료일 날짜가 기준
  const now = new Date('2026-01-30T14:59:00Z');
  assert.equal(isPhotoPurgeDue('2026-01-01', jstDateString(now)), false);
  assert.equal(isPhotoPurgeDue('2026-01-01', jstDateString(new Date('2026-01-30T15:00:00Z'))), true);
});

test('사진을 지울 체크인 고르기: 기한이 지났고 사진 ID 가 남은 것', () => {
  const rows = [
    { id: 1, guestsJson: guests, booking: { endDate: '2026-01-01' } },
    { id: 2, guestsJson: guests, booking: { endDate: '2026-01-02' } },
    { id: 3, guestsJson: stripPhotos(guests), booking: { endDate: '2026-01-01' } }
  ];
  assert.deepEqual(selectPhotoPurgeTargets(rows, '2026-01-31').map((r) => r.id), [1]);
  assert.deepEqual(selectPhotoPurgeTargets(rows, '2026-02-01').map((r) => r.id), [1, 2]);
});

test('이용자를 적지 않은 체크인은 기한이 지난 뒤 90일 동안만 폴더를 살펴봄', () => {
  const rows = [{ id: 1, guestsJson: '[]', booking: { endDate: '2026-01-01' } }];
  assert.equal(selectPhotoPurgeTargets(rows, '2026-01-30').length, 0);
  assert.equal(selectPhotoPurgeTargets(rows, '2026-01-31').length, 1);
  assert.equal(selectPhotoPurgeTargets(rows, addDays('2026-01-01', 120)).length, 1);
  assert.equal(selectPhotoPurgeTargets(rows, addDays('2026-01-01', 121)).length, 0);
});

test('사진 ID 를 뺀 guestsJson: 이름·종류·번호는 남고, 다시 해도 같음', () => {
  const stripped = JSON.parse(stripPhotos(guests));
  assert.deepEqual(stripped, [
    { name: 'HONG GILDONG', kind: 'kr', idNumber: '123456789012', photos: {} },
    { name: 'KIM', kind: 'jp', idNumber: null, photos: {} }
  ]);
  assert.equal(stripPhotos(stripPhotos(guests)), stripPhotos(guests));
  assert.equal(hasPhotos(guests), true);
  assert.equal(hasPhotos(stripPhotos(guests)), false);
  assert.equal(hasPhotos('깨짐'), false);
});

test('5년 뒤 가리기: 이름·번호는 ***, 번호가 없으면 없는 채로, 종류는 남고, 다시 해도 같음', () => {
  const masked = JSON.parse(maskGuests(guests));
  assert.deepEqual(masked, [
    { name: '***', kind: 'kr', idNumber: '***', photos: {} },
    { name: '***', kind: 'jp', idNumber: null, photos: {} }
  ]);
  assert.equal(maskGuests(maskGuests(guests)), maskGuests(guests));
  assert.equal(maskGuests('깨짐'), '[]');
});

test('지울 파일: 남길 서명 파일만 빼고 모두', () => {
  assert.deepEqual(namesToRemove(['a.jpg', 'signature-x.png', 'b.jpg'], 'signature-x.png'), ['a.jpg', 'b.jpg']);
  assert.deepEqual(namesToRemove(['a.jpg', 'signature-x.png']), ['a.jpg', 'signature-x.png']);
  assert.equal(baseName('checkins/12/signature-x.png'), 'signature-x.png');
  assert.equal(baseName(null), null);
});

test('행이 없는 폴더 찾기', () => {
  assert.deepEqual(orphanFolderIds([1, 2, 3, 9], [1, 3]), [2, 9]);
  assert.deepEqual(orphanFolderIds([], [1]), []);
});
