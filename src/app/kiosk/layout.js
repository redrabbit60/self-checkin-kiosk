import '../globals.css';
import { FONT_VARIABLES } from '../fonts';

// 매장 키오스크 전용 레이아웃 (고객용 사이트([site])와 관리 화면과 별개)
export const metadata = {
  title: { absolute: 'Self Check-in Kiosk' },
  robots: { index: false, follow: false }
};

// 확대·축소를 막아 손가락으로 잘못 눌러 화면이 커지지 않게 함
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover'
};

export default function KioskLayout({ children }) {
  return (
    <html lang="ko" className={`${FONT_VARIABLES} h-full antialiased`}>
      <body className="theme-light min-h-full select-none touch-manipulation">
        <main className="mx-auto flex min-h-dvh w-full max-w-[820px] flex-col px-10 py-12">{children}</main>
      </body>
    </html>
  );
}
