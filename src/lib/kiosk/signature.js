// 서명 판정 (순수 함수: 화면·테스트 공용). 화면을 한 번 톡 친 것은 서명으로 치지 않음
// 점의 좌표는 화면의 CSS 픽셀

export const MIN_SIGNATURE_LENGTH = 150; // 모든 획을 이은 길이
export const MIN_SIGNATURE_EXTENT = 60; // 그은 범위(가로세로 상자)의 대각선 길이: 한 자리에서 문지른 것을 거름

/** 한 획(점 배열)의 길이 */
export function strokeLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return total;
}

/** 획 배열 전체가 서명으로 충분한지 */
export function isSignatureDrawn(strokes) {
  const points = strokes.flat();
  if (points.length < 2) return false;
  const total = strokes.reduce((sum, stroke) => sum + strokeLength(stroke), 0);
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const extent = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  return total >= MIN_SIGNATURE_LENGTH && extent >= MIN_SIGNATURE_EXTENT;
}
