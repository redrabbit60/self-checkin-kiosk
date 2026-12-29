// 화면 안의 자판 (순수 함수: 화면·테스트 공용). 매장 키오스크에는 물리 자판이 없고, 전체 화면의 브라우저에서는 OS 의 터치 자판이 뜨지 않을 수 있어 직접 그림

export const KEY = { DELETE: 'delete', CLEAR: 'clear', SPACE: 'space', VOICED: 'voiced', SEMI_VOICED: 'semiVoiced', SMALL: 'small' };

// 빈자리는 null (자리를 비워 두어 오십음도의 칸을 맞춤)
export const KEYBOARD_ROWS = {
  latin: [[...'QWERTYUIOP'], [...'ASDFGHJKL'], [...'ZXCVBNM', '-', "'"]],
  kana: [
    [...'アカサタナハマヤラワ'],
    [...'イキシチニヒミ', null, ...'リヲ'],
    [...'ウクスツヌフムユルン'],
    [...'エケセテネヘメ', null, ...'レー'],
    [...'オコソトノホモヨロ', null]
  ]
};

const FULL_SIZE = 'アイウエオツヤユヨワ';
const SMALL_SIZE = 'ァィゥェォッャュョヮ';
const COMBINING_MARK = { [KEY.VOICED]: '\u3099', [KEY.SEMI_VOICED]: '\u309A' };

// ハ → バ, 다시 누르면 バ → ハ. 탁점이 붙지 않는 글자는 그대로
function toggleMark(char, mark) {
  const plain = char.normalize('NFD')[0];
  const marked = (plain + mark).normalize('NFC');
  return marked.length === 1 && marked !== char ? marked : plain;
}

function toggleSmall(char) {
  if (FULL_SIZE.includes(char)) return SMALL_SIZE[FULL_SIZE.indexOf(char)];
  if (SMALL_SIZE.includes(char)) return FULL_SIZE[SMALL_SIZE.indexOf(char)];
  return char;
}

/** 지금 값에서 키 하나를 눌렀을 때의 값. 탁점·반탁점·작은 글자는 마지막 글자를 바꿈 */
export function pressKey(value, key) {
  const last = value.slice(-1);
  const withLast = (char) => value.slice(0, -1) + char;
  switch (key) {
    case KEY.DELETE:
      return value.slice(0, -1);
    case KEY.CLEAR:
      return '';
    case KEY.SPACE:
      return value === '' || last === ' ' ? value : `${value} `;
    case KEY.VOICED:
    case KEY.SEMI_VOICED:
      return last ? withLast(toggleMark(last, COMBINING_MARK[key])) : value;
    case KEY.SMALL:
      return last ? withLast(toggleSmall(last)) : value;
    default:
      return value + key;
  }
}
