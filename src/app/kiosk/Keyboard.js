'use client';

import { KEY, KEYBOARD_ROWS, pressKey } from '@/lib/kiosk/keyboard';

const letterKey = 'h-16 rounded-xl border border-cloud-gray bg-mist-gray text-2xl font-semibold active:bg-cloud-gray';
const controlKey = 'h-16 flex-1 rounded-xl border border-cloud-gray text-lg font-semibold active:bg-mist-gray';

/**
 * 화면 안의 자판
 * @param {'latin' | 'kana'} props.layout
 * @param {boolean} props.withSpace 성과 이름을 함께 넣는 칸에서만 띄어쓰기 키를 보임
 */
export default function Keyboard({ layout, value, maxLength, withSpace = false, onChange, t }) {
  const press = (key) => onChange(pressKey(value, key).slice(0, maxLength));
  return (
    <div className="flex flex-col gap-2">
      {KEYBOARD_ROWS[layout].map((row, index) => (
        <div key={index} className="grid grid-cols-10 gap-2">
          {row.map((char, column) => (char
            ? <button key={char} type="button" className={letterKey} onClick={() => press(char)}>{char}</button>
            : <span key={column} />))}
        </div>
      ))}
      <div className="flex gap-2">
        {layout === 'kana' && (
          <>
            <button type="button" className={controlKey} onClick={() => press(KEY.VOICED)}>濁点 ゛</button>
            <button type="button" className={controlKey} onClick={() => press(KEY.SEMI_VOICED)}>半濁点 ゜</button>
            <button type="button" className={controlKey} onClick={() => press(KEY.SMALL)}>小文字 ャ</button>
          </>
        )}
        {withSpace && <button type="button" className={controlKey} onClick={() => press(KEY.SPACE)}>{t.keySpace}</button>}
        <button type="button" className={controlKey} onClick={() => press(KEY.CLEAR)}>{t.keypadClear}</button>
        <button type="button" className={controlKey} onClick={() => press(KEY.DELETE)}>{t.keypadDelete}</button>
      </div>
    </div>
  );
}
