// 견본 데이터. 사람·전화번호·시설은 모두 지어낸 것
import { hashPassword } from '../password.js';
import { KIOSK_ROLE } from '../adminPaths.js';
import { lookupDates } from '../kiosk/lookup.js';

// 내 컴퓨터에서 화면을 여는 용도의 계정 (메모리 안에만 있음)
export const DEMO_KIOSK_ACCOUNT = { username: 'kiosk', password: 'demo-kiosk' };

const OPTIONS = [
  { id: 1, key: 'basic', nameKr: '기본 플랜', nameJp: 'ベーシックプラン' },
  { id: 2, key: 'standard', nameKr: '스탠다드 플랜', nameJp: 'スタンダードプラン' },
  { id: 3, key: 'projector', nameKr: '프로젝터', nameJp: 'プロジェクター' },
  { id: 4, key: 'whiteboard', nameKr: '화이트보드', nameJp: 'ホワイトボード' }
];

const SPACES = [
  { id: 1, nameKr: '스튜디오 A', nameJp: 'スタジオ A', nameEn: 'Studio A' },
  { id: 2, nameKr: '회의실 B', nameJp: '会議室 B', nameEn: 'Meeting Room B' }
];

export async function createSeed(now = new Date()) {
  const { today, tomorrow } = lookupDates(now);
  const common = { status: '예약완료', startDate: today, endDate: tomorrow };
  return {
    users: [{ id: 1, email: DEMO_KIOSK_ACCOUNT.username, password: await hashPassword(DEMO_KIOSK_ACCOUNT.password), role: KIOSK_ROLE, lastLoginAt: null }],
    spaces: SPACES,
    options: OPTIONS,
    bookings: [
      {
        ...common, id: 1, site: 'kr', spaceId: 1, phone: '010-1234-5678', passportName: 'KIM MINJUN', nameKana: '', userEmail: 'minjun@example.com',
        startTime: '10:00', endTime: '18:00', planType: 'standard', extrasJson: '{"projector":1}', totalPriceJpy: 12000
      },
      {
        ...common, id: 2, site: 'jp', spaceId: 2, phone: '090-1234-5678', passportName: '', nameKana: 'ヤマダ タロウ', userEmail: 'taro@example.com',
        startTime: '13:00', endTime: '17:00', planType: 'basic', extrasJson: '{"whiteboard":2}', totalPriceJpy: 8000
      }
    ]
  };
}
