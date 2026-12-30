import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DEMO_KIOSK_ACCOUNT } from '@/lib/demo/seed';

export const dynamic = 'force-dynamic';

const PAGES = [
  ['/kiosk', 'キオスク', '予約の呼び出しから署名までの、お客様の画面（縦長）'],
  ['/demo', 'スタッフ役', '支払い待ちの受付を完了にする、見本用の画面'],
  ['/admin/system/face-check', '顔照合の試作', '身分証の写真とカメラの顔を比べる画面']
];
const GUESTS = [
  ['한국어 / English', '010-1234-5678', 'KIM'],
  ['日本語', '090-1234-5678', 'ヤマダ']
];

export default function DemoHome() {
  if (process.env.NODE_ENV === 'production') notFound();
  return (
    <>
      <h1 className="text-3xl font-bold">Self Check-in Kiosk</h1>
      <ul className="mt-8 flex flex-col gap-3">
        {PAGES.map(([href, name, note]) => (
          <li key={href}>
            <Link href={href} className="block rounded-xl border border-cloud-gray p-5 hover:bg-mist-gray">
              <span className="text-lg font-semibold">{name}</span>
              <span className="mt-1 block text-sm text-black/60">{note}</span>
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="mt-10 text-xl font-bold">見本の予約</h2>
      <table className="mt-3 w-full text-left text-sm">
        <thead className="text-black/60"><tr><th className="py-2">言葉</th><th>電話番号</th><th>姓</th></tr></thead>
        <tbody>{GUESTS.map(([lang, phone, surname]) => <tr key={phone} className="border-t border-cloud-gray"><td className="py-2">{lang}</td><td>{phone}</td><td>{surname}</td></tr>)}</tbody>
      </table>
      <p className="mt-6 text-sm text-black/60">キオスクのログイン：{DEMO_KIOSK_ACCOUNT.username} / {DEMO_KIOSK_ACCOUNT.password}</p>
    </>
  );
}
