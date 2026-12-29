import '../globals.css';
import { FONT_VARIABLES } from '../fonts';

// 매장 키오스크 전용 레이아웃 (고객용 사이트([site])와 관리 화면과 별개)
export const metadata = {
  title: { absolute: 'Self Check-in Kiosk' },
  robots: { index: false, follow: false }
};

// 확대·축소를 막음. 데스크톱 Chrome 은 이 값을 보지 않으므로 body 의 touch-action 에서도 막음 (확대한 채로 다음 손님에게 넘어가지 않게)
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover'
};

// 세로 화면(1080×1920)에서 1rem = 24px 이 되게 하고, 더 작은 창에서는 같은 비율로 줄여 화면 전체가 보이게 함
const ROOT_FONT_SIZE = 'clamp(12px, min(2.2222vw, 1.25vh), 24px)';

export default function KioskLayout({ children }) {
  return (
    <html lang="ko" className={`${FONT_VARIABLES} h-full antialiased has-[[aria-modal=true]]:overflow-hidden`} style={{ fontSize: ROOT_FONT_SIZE }}>
      <body className="min-h-full select-none touch-pan-x touch-pan-y">
        <main className="theme-light mx-auto flex min-h-dvh w-full max-w-[45rem] flex-col px-10 py-12">{children}</main>
      </body>
    </html>
  );
}
