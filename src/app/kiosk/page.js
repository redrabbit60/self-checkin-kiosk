import { requireKiosk } from '@/lib/auth';
import KioskApp from './KioskApp';
import KioskLogin from './KioskLogin';

export const dynamic = 'force-dynamic';

export default async function KioskPage() {
  const session = await requireKiosk();
  return session ? <KioskApp /> : <KioskLogin />;
}
