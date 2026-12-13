// 사진을 올리기 전에 줄이는 크기 규칙 (순수 함수: 화면·테스트 공용. Buffer 를 쓰지 않아 화면에서 가져와도 됨)
export const MAX_IMAGE_EDGE_PX = 2000;
export const JPEG_QUALITY = 0.85;

/** 긴 변이 max 를 넘지 않게 줄인 크기 (이미 작으면 그대로) */
export function fitWithin(width, height, max = MAX_IMAGE_EDGE_PX) {
  const longest = Math.max(width, height);
  if (longest <= max) return { width, height };
  const scale = max / longest;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
