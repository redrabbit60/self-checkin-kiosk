// 촬영한 사진을 올리기 전에 줄임 (키오스크 카메라 원본은 10MB 가 넘기도 함): 긴 변 2000px 이하의 JPEG 로 다시 저장
import { JPEG_QUALITY, MAX_IMAGE_EDGE_PX, fitWithin } from '@/lib/kiosk/imageSize';

async function decode(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      // 사진에 적힌 회전 정보대로 세워서 읽음
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      // 읽지 못하면 아래의 <img> 로 다시 시도
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** @returns {Promise<Blob>} image/jpeg */
export async function prepareImage(file) {
  const source = await decode(file);
  const { width, height } = fitWithin(source.naturalWidth ?? source.width, source.naturalHeight ?? source.height, MAX_IMAGE_EDGE_PX);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(source, 0, 0, width, height);
  source.close?.();
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('encode failed'))), 'image/jpeg', JPEG_QUALITY);
  });
}
