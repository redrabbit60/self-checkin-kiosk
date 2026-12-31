'use client';

import { Delete } from 'lucide-react';
import { KEY, KEYBOARD_ROWS, pressKey } from '@/lib/kiosk/keyboard';

export const letterKey = 'rounded-control bg-surface-soft font-medium text-title active:bg-brand active:text-white';
export const controlKey = 'flex items-center justify-center gap-2.5 rounded-control border-2 border-line bg-white text-note font-medium text-title active:bg-surface-light';

// 한 줄에 10칸. 열 개가 안 되는 줄은 같은 크기로 가운데에 모음
const KEY_WIDTH = 'w-[calc((100%-4.5rem)/10)]';

/**
 * 화면 안의 자판
 * @param {'latin' | 'kana'} props.layout
 * @param {boolean} props.withSpace 성과 이름을 함께 넣는 칸에서만 띄어쓰기 키를 보임
 */
export default function Keyboard({ layout, value, maxLength, withSpace = false, onChange, t }) {
  const press = (key) => onChange(pressKey(value, key).slice(0, maxLength));
  const control = `${controlKey} h-18 flex-1`;
  return (
    <div className="flex flex-col gap-2">
      {KEYBOARD_ROWS[layout].map((row, index) => (
        <div key={index} className="flex justify-center gap-2">
          {row.map((char, column) => (char
            ? <button key={char} type="button" className={`${letterKey} ${KEY_WIDTH} h-20 text-h3`} onClick={() => press(char)}>{char}</button>
            : <span key={column} className={KEY_WIDTH} />))}
        </div>
      ))}
      {layout === 'kana' && (
        <div className="flex gap-2">
          <button type="button" className={control} onClick={() => press(KEY.VOICED)}>濁点 ゛</button>
          <button type="button" className={control} onClick={() => press(KEY.SEMI_VOICED)}>半濁点 ゜</button>
          <button type="button" className={control} onClick={() => press(KEY.SMALL)}>小文字 ャ</button>
        </div>
      )}
      <div className="flex gap-2">
        <button type="button" className={control} onClick={() => press(KEY.CLEAR)}>{t.keypadClear}</button>
        {withSpace && <button type="button" className={`${control} !flex-[2]`} onClick={() => press(KEY.SPACE)}>{t.keySpace}</button>}
        <button type="button" className={control} onClick={() => press(KEY.DELETE)}><Delete aria-hidden className="size-7" />{t.keypadDelete}</button>
      </div>
    </div>
  );
}
