import { JPEG_QUALITY, MAX_IMAGE_EDGE_PX, fitWithin } from '@/lib/kiosk/imageSize';

/**
 * 카메라 영상의 지금 장면을 긴 변 2000px 이하의 JPEG 로 만듦
 * @param {HTMLVideoElement} video
 * @returns {Promise<Blob>} image/jpeg
 */
export function captureFrame(video) {
  const { width, height } = fitWithin(video.videoWidth, video.videoHeight, MAX_IMAGE_EDGE_PX);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(video, 0, 0, width, height);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('encode failed'))), 'image/jpeg', JPEG_QUALITY);
  });
}
