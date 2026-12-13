// 신분증 사진 저장소(createIdDocStore 가 돌려주는 모양)의 메모리 대역과, 체크인 표의 메모리 대역 (테스트 전용)
export function memoryStore(initial = {}) {
  const files = new Map(Object.entries(initial)); // 'checkins/12/a.jpg' → 바이트
  const store = {
    files,
    failRemove: false,
    async upload(path, bytes, contentType) {
      if (files.has(path)) throw new Error('already exists');
      files.set(path, { bytes, contentType });
    },
    async listFiles(checkinId) {
      return [...files.keys()].filter((p) => p.startsWith(`checkins/${checkinId}/`)).map((p) => p.split('/')[2]);
    },
    async listCheckinIds() {
      return [...new Set([...files.keys()].map((p) => Number(p.split('/')[1])))];
    },
    async remove(paths) {
      if (store.failRemove) throw new Error('storage down');
      for (const path of paths) files.delete(path);
    }
  };
  return store;
}

// bookingCheckin 표만 흉내 냄. where 는 { id } · { bookingId } · { id: { in } } 를 받고, 관계 조건(booking)은 무시함
export function memoryDb(rows) {
  const matches = (row, where = {}) => Object.entries(where).every(([key, cond]) => {
    if (key === 'booking') return true;
    if (cond && typeof cond === 'object' && 'in' in cond) return cond.in.includes(row[key]);
    return row[key] === cond;
  });
  return {
    rows,
    bookingCheckin: {
      findUnique: async ({ where }) => rows.find((r) => matches(r, where)) ?? null,
      findMany: async ({ where }) => rows.filter((r) => matches(r, where)),
      update: async ({ where, data }) => {
        const index = rows.findIndex((r) => matches(r, where));
        rows[index] = { ...rows[index], ...data }; // 행을 새 객체로 바꿔, 전에 읽어 간 값(스냅샷)은 그대로 둠
        return rows[index];
      }
    }
  };
}
