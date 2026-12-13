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

// bookingCheckin 표(와 선택한 예약·감사 기록)를 흉내 냄.
// where 는 { 열: 값 } · { in } · { not: null } 과 { id }·{ bookingId } 를 받고, 관계 조건(booking)은 무시함
// bookings 를 주면 findUnique 의 include.booking 에 { id, bookingNumber, status } 를 붙이고, booking.updateMany 로 상태를 바꿀 수 있음
export function memoryDb(rows, { bookings = [] } = {}) {
  const same = (a, b) => (a instanceof Date && b instanceof Date ? a.getTime() === b.getTime() : a === b);
  const matches = (row, where = {}) => Object.entries(where).every(([key, cond]) => {
    if (key === 'booking') return true;
    if (cond && typeof cond === 'object' && !(cond instanceof Date)) {
      if ('in' in cond) return cond.in.includes(row[key]);
      if ('not' in cond) return !same(row[key], cond.not);
    }
    return same(row[key], cond);
  });
  const withBooking = (row) => (row ? { ...row, booking: bookings.find((b) => b.id === row.bookingId) } : row);
  const db = {
    rows,
    bookings,
    auditLogs: [],
    failAudit: false,
    bookingCheckin: {
      findUnique: async ({ where, include }) => {
        const row = rows.find((r) => matches(r, where)) ?? null;
        return include?.booking ? withBooking(row) : row;
      },
      findMany: async ({ where }) => rows.filter((r) => matches(r, where)),
      update: async ({ where, data }) => {
        const index = rows.findIndex((r) => matches(r, where));
        rows[index] = { ...rows[index], ...data }; // 행을 새 객체로 바꿔, 전에 읽어 간 값(스냅샷)은 그대로 둠
        return rows[index];
      },
      updateMany: async ({ where, data }) => {
        let count = 0;
        rows.forEach((row, index) => {
          if (!matches(row, where)) return;
          rows[index] = { ...row, ...data };
          count++;
        });
        return { count };
      }
    },
    booking: {
      updateMany: async ({ where, data }) => {
        let count = 0;
        bookings.forEach((booking, index) => {
          if (!matches(booking, where)) return;
          bookings[index] = { ...booking, ...data };
          count++;
        });
        return { count };
      }
    },
    auditLog: {
      create: async ({ data }) => {
        if (db.failAudit) throw new Error('audit down');
        db.auditLogs.push(data);
      }
    },
    // 실제 DB 와 달리 되돌리지 않음 (되돌아가는 동작은 테스트에서 따로 확인하지 않음)
    $transaction: async (fn) => fn(db)
  };
  return db;
}
