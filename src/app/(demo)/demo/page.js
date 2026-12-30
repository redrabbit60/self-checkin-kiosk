import { revalidatePath } from 'next/cache';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { deriveStep, parseGuests } from '@/lib/kiosk/steps';

export const dynamic = 'force-dynamic';

const closedInProduction = () => {
  if (process.env.NODE_ENV === 'production') notFound();
};

// 직원이 결제를 받은 것으로 함 (키오스크는 5초마다 물어 완료 화면으로 넘어감)
async function complete(formData) {
  'use server';
  closedInProduction();
  const now = new Date();
  await db.bookingCheckin.updateMany({ where: { id: Number(formData.get('id')), agreedAt: { not: null }, completedAt: null }, data: { paidAt: now, completedAt: now } });
  revalidatePath('/demo');
}

const STEP_LABEL = { review: '内容の確認中', agree: '署名の前', payment: '支払い待ち', done: '完了' };

export default async function DemoStaffPage() {
  closedInProduction();
  const checkins = await db.bookingCheckin.findMany();
  return (
    <>
      <h1 className="text-3xl font-bold">スタッフ役の画面（見本）</h1>
      {checkins.length === 0 && <p className="mt-8 text-black/60">受付はまだありません。</p>}
      <ul className="mt-8 flex flex-col gap-3">
        {checkins.map((checkin) => {
          const step = deriveStep(checkin);
          return (
            <li key={checkin.id} className="flex items-center justify-between gap-4 rounded-xl border border-cloud-gray p-5">
              <div>
                <p className="font-semibold">受付 {checkin.id}・{STEP_LABEL[step]}</p>
                <p className="mt-1 text-sm text-black/60">ご利用者 {parseGuests(checkin.guestsJson).length} 名・予約金額 ¥{checkin.booking.totalPriceJpy.toLocaleString('en-US')}</p>
              </div>
              {step === 'payment' && (
                <form action={complete}>
                  <input type="hidden" name="id" value={checkin.id} />
                  <button type="submit" className="rounded bg-ink-black px-5 py-3 text-sm font-semibold text-white">支払いを受け取った</button>
                </form>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
