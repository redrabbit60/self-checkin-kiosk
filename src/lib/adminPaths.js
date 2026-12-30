// 관리 화면·키오스크의 권한과 경로 (서버·브라우저 공용)
export const PORTAL_ROLES = ['admin', 'staff'];

// 키오스크 계정의 권한. 관리 화면에는 들어갈 수 없고 /api/kiosk/* 만 호출할 수 있음
export const KIOSK_ROLE = 'kiosk';
export const KIOSK_HOME_PATH = '/kiosk';

export function isKioskPagePath(pathname) {
  return pathname === KIOSK_HOME_PATH || pathname.startsWith(`${KIOSK_HOME_PATH}/`);
}

export function hasPortalAccess(session, roles = PORTAL_ROLES) {
  return roles.includes(session?.role);
}
