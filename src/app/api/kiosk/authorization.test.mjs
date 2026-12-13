// 키오스크 API 는 로그인을 뺀 모든 핸들러가 첫 줄에서 authorizeKioskApi() 로 키오스크 계정(DB 확인)만 통과시키는지 검사
// 그리고 키오스크 권한은 관리자 포털·관리 API 의 권한 판정을 통과하지 못함
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { KIOSK_ROLE, PORTAL_ROLES, hasPortalAccess, isKioskPagePath } from '../../../lib/adminPaths.js';

const kioskApiDir = path.dirname(fileURLToPath(import.meta.url));
const routeFiles = fs.readdirSync(kioskApiDir, { recursive: true })
  .filter((f) => path.basename(f) === 'route.js')
  .sort();

const HANDLER = /export\s+(?:async\s+)?function\s+(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\s*\([^)]*\)\s*\{/g;
const GUARD_FIRST = /^(?:\s|\/\/[^\n]*\n)*const \{[^}]*\bdenied\b[^}]*\} = await authorizeKioskApi\(\);\s*if \(denied\) return denied;/;

test('키오스크 API 의 모든 핸들러(로그인 제외)가 첫 줄에서 authorizeKioskApi() 를 호출', () => {
  const missing = [];
  let count = 0;
  for (const rel of routeFiles) {
    if (rel.startsWith('login')) continue;
    const source = fs.readFileSync(path.join(kioskApiDir, rel), 'utf8');
    for (const match of source.matchAll(HANDLER)) {
      count++;
      if (!GUARD_FIRST.test(source.slice(match.index + match[0].length))) missing.push(`${rel} ${match[1]}`);
    }
  }
  assert.deepEqual(missing, []);
  assert.ok(count >= 3, `핸들러 ${count}개`);
});

test('키오스크 API 는 예약번호를 다루지 않음', () => {
  for (const rel of routeFiles) {
    const source = fs.readFileSync(path.join(kioskApiDir, rel), 'utf8');
    assert.doesNotMatch(source, /bookingNumber/, rel);
  }
});

test('키오스크 권한은 관리자 포털 권한이 아님 (관리 API·관리 화면의 판정을 통과하지 못함)', () => {
  assert.equal(PORTAL_ROLES.includes(KIOSK_ROLE), false);
  assert.equal(hasPortalAccess({ role: KIOSK_ROLE }), false);
  assert.equal(hasPortalAccess({ role: KIOSK_ROLE, isAdmin: true }), false);
  assert.equal(hasPortalAccess({ role: KIOSK_ROLE }, ['admin']), false);
});

test('/kiosk 경로 판정', () => {
  assert.equal(isKioskPagePath('/kiosk'), true);
  assert.equal(isKioskPagePath('/kiosk/x'), true);
  assert.equal(isKioskPagePath('/kioskette'), false);
  assert.equal(isKioskPagePath('/api/kiosk/lookup'), false);
});
