/** 로그인 같은 중요한 동작의 기록. 견본에서는 서버의 로그에만 남김 (실패해도 요청을 막지 않음) */
export function writeAuditLogSafely({ actor, action, entityType, entityId }) {
  console.info('[audit]', JSON.stringify({ action, actorId: actor?.id ?? null, entityType, entityId: entityId ?? null }));
}
