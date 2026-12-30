import '../globals.css';

export const metadata = { title: 'Self Check-in Kiosk' };

export default function DemoLayout({ children }) {
  return (
    <html lang="ja">
      <body><main className="mx-auto max-w-2xl px-6 py-12 [word-break:normal]">{children}</main></body>
    </html>
  );
}
