// Prisma 클라이언트에서 키오스크가 쓰는 만큼만 흉내 낸 메모리 DB (견본용)
//   where: { 열: 값 | { in } | { not } | { lt·lte·gt·gte } } 와 관계(booking) 안의 조건
//   행은 늘 새 객체로 바꿔 넣어, 전에 읽어 간 값은 그대로 둠
const COMPARE = {
  in: (value, list) => list.includes(value),
  not: (value, other) => value !== other,
  lt: (value, limit) => value < limit,
  lte: (value, limit) => value <= limit,
  gt: (value, limit) => value > limit,
  gte: (value, limit) => value >= limit
};

function matches(row, where = {}) {
  return Object.entries(where).every(([key, condition]) => {
    if (condition === null || typeof condition !== 'object' || condition instanceof Date) return row[key] === condition;
    if (Object.keys(condition).every((op) => op in COMPARE)) return Object.entries(condition).every(([op, operand]) => COMPARE[op](row[key], operand));
    return Boolean(row[key]) && matches(row[key], condition);
  });
}

/**
 * @param {object[]} rows 행을 담는 배열 (관계를 붙일 때 다른 표도 같은 배열을 봄)
 * @param {{unique?: string, defaults?: () => object, expand?: (row: object) => object}} options
 *   unique: 겹치면 P2002 로 실패하는 열 / expand: 읽을 때 관계를 붙임
 */
function createTable(rows, { unique, defaults = () => ({}), expand = (row) => row } = {}) {
  let lastId = Math.max(0, ...rows.map((row) => row.id ?? 0));
  const select = (where) => rows.map(expand).filter((row) => matches(row, where));
  const replace = (where, data) => {
    const ids = new Set(select(where).map((row) => row.id));
    rows.forEach((row, index) => {
      if (ids.has(row.id)) rows[index] = { ...row, ...data };
    });
    return ids.size;
  };

  return {
    findMany: async ({ where } = {}) => select(where),
    findUnique: async ({ where }) => select(where)[0] ?? null,
    async findUniqueOrThrow({ where }) {
      const [row] = select(where);
      if (!row) throw Object.assign(new Error('No record found'), { code: 'P2025' });
      return row;
    },
    async create({ data }) {
      if (unique && rows.some((row) => row[unique] === data[unique])) throw Object.assign(new Error(`Unique constraint failed: ${unique}`), { code: 'P2002' });
      const row = { ...defaults(), ...data, id: ++lastId };
      rows.push(row);
      return expand(row);
    },
    async update({ where, data }) {
      if (replace(where, data) === 0) throw Object.assign(new Error('No record found'), { code: 'P2025' });
      return select(where)[0];
    },
    updateMany: async ({ where, data }) => ({ count: replace(where, data) }),
    async deleteMany({ where } = {}) {
      const ids = new Set(select(where).map((row) => row.id));
      const kept = rows.filter((row) => !ids.has(row.id));
      rows.splice(0, rows.length, ...kept);
      return { count: ids.size };
    }
  };
}

const emptyCheckin = () => ({
  startedAt: new Date(), agreedAt: null, termsVersion: null, signaturePath: null, guestsJson: '[]', paidAt: null, completedAt: null
});

export function createMemoryDb({ users = [], bookings = [], spaces = [], options = [] } = {}) {
  const checkins = [];
  return {
    user: createTable([...users]),
    booking: createTable(bookings, { expand: (row) => ({ ...row, checkin: checkins.find((c) => c.bookingId === row.id) ?? null }) }),
    bookingCheckin: createTable(checkins, {
      unique: 'bookingId', // 예약당 체크인 1행
      defaults: emptyCheckin,
      expand: (row) => ({ ...row, booking: bookings.find((b) => b.id === row.bookingId) ?? null })
    }),
    space: createTable([...spaces]),
    bookingOption: createTable([...options]),
    kioskLookupAttempt: createTable([])
  };
}
