import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitWithin } from './imageSize.js';
import { MAX_SIGNATURE_BYTES, parsePngDataUrl, sniffImageType } from './uploadRules.js';

const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0];
const JPEG = [0xff, 0xd8, 0xff, 0xe0, 0, 0];
const WEBP = [0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50];

test('첫 바이트로 JPEG·PNG·WebP 를 가림', () => {
  assert.deepEqual(sniffImageType(Uint8Array.from(JPEG)), { contentType: 'image/jpeg', ext: 'jpg' });
  assert.deepEqual(sniffImageType(Uint8Array.from(PNG)), { contentType: 'image/png', ext: 'png' });
  assert.deepEqual(sniffImageType(Uint8Array.from(WEBP)), { contentType: 'image/webp', ext: 'webp' });
});

test('이미지가 아닌 파일은 이름·종류가 무엇이든 거절 (HTML·SVG·GIF·빈 파일)', () => {
  for (const text of ['<html><script>', '<svg xmlns', 'GIF89a']) assert.equal(sniffImageType(Buffer.from(text)), null, text);
  assert.equal(sniffImageType(new Uint8Array()), null);
  assert.equal(sniffImageType(Uint8Array.from([0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x41, 0x56, 0x45])), null);
});

test('서명: PNG data URL 만 받음', () => {
  const url = (bytes) => `data:image/png;base64,${Buffer.from(bytes).toString('base64')}`;
  assert.equal(parsePngDataUrl(url(PNG)).length, PNG.length);
  assert.equal(parsePngDataUrl(url(JPEG)), null, '내용이 JPEG 면 거절');
  assert.equal(parsePngDataUrl(`data:image/jpeg;base64,${Buffer.from(PNG).toString('base64')}`), null);
  assert.equal(parsePngDataUrl('data:image/png;base64,'), null);
  assert.equal(parsePngDataUrl(null), null);
  const big = Buffer.concat([Buffer.from(PNG), Buffer.alloc(MAX_SIGNATURE_BYTES)]);
  assert.equal(parsePngDataUrl(url(big)), null);
});

test('사진 줄이기: 긴 변을 2000px 로, 작은 사진은 그대로', () => {
  assert.deepEqual(fitWithin(4000, 3000), { width: 2000, height: 1500 });
  assert.deepEqual(fitWithin(3000, 4000), { width: 1500, height: 2000 });
  assert.deepEqual(fitWithin(1600, 1200), { width: 1600, height: 1200 });
  assert.deepEqual(fitWithin(10000, 1), { width: 2000, height: 1 });
});
