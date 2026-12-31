import { Noto_Sans_JP, Noto_Sans_KR, Roboto } from 'next/font/google';

// 빌드할 때 받아 두고 이 서버에서 내보냄 (키오스크의 OS 에 어떤 글꼴이 있는지에 기대지 않음)
const latin = Roboto({ subsets: ['latin'], variable: '--font-latin' });
const korean = Noto_Sans_KR({ preload: false, variable: '--font-kr' });
const japanese = Noto_Sans_JP({ preload: false, variable: '--font-jp' });

export const FONT_VARIABLES = `${latin.variable} ${korean.variable} ${japanese.variable}`;
