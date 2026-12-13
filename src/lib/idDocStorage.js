/**
 * 신분증·여권 사진과 서명을 두는 비공개 버킷을 다룹니다 (서버 전용).
 * - 공개 버킷(public-uploads)은 주소만 알면 누구나 볼 수 있으므로 쓰지 않습니다.
 * - 보는 사람은 직원 화면이 5분만 쓸 수 있는 주소를 그때그때 만들어 줍니다.
 * - 파일은 `checkins/{체크인 ID}/{이름}` 에 둡니다. 체크인마다 폴더가 따로라, 폴더 이름만으로 어느 체크인의 파일인지 정해집니다.
 */
import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { checkStorageMatchesDatabase } from './storageGuard.js';

export const ID_DOC_BUCKET = 'id-docs';
export const SIGNED_URL_SECONDS = 5 * 60;
const ROOT_FOLDER = 'checkins';
const LIST_PAGE = 1000;

export const checkinFolder = (checkinId) => `${ROOT_FOLDER}/${checkinId}`;

const randomHex = () => crypto.randomBytes(8).toString('hex');

/** 사진 파일 이름 (slot-이용자 순번-무작위 16자리.확장자) */
export function newPhotoName(slot, guestIndex, ext, random = randomHex()) {
  return `${slot}-${guestIndex}-${random}.${ext}`;
}

export function newSignatureName(random = randomHex()) {
  return `signature-${random}.png`;
}

const isNotFound = (error) => String(error?.statusCode) === '404' || error?.status === 404 || /not.?found/i.test(error?.message || '');
const isAlreadyExists = (error) => String(error?.statusCode) === '409' || error?.status === 409 || /already.?exists|duplicate/i.test(error?.message || '');

/**
 * 버킷이 비공개인지 확인하고, 없으면 비공개로 만듭니다. 공개로 되어 있거나 확인하지 못하면 throw.
 * @param storage supabase.storage
 */
export async function ensurePrivateBucket(storage) {
  let { data, error } = await storage.getBucket(ID_DOC_BUCKET);
  if (!data) {
    if (!isNotFound(error)) throw new Error(`${ID_DOC_BUCKET} 버킷을 확인하지 못했습니다: ${error?.message || '알 수 없는 오류'}`);
    const { error: createError } = await storage.createBucket(ID_DOC_BUCKET, { public: false });
    if (createError && !isAlreadyExists(createError)) throw new Error(`${ID_DOC_BUCKET} 버킷을 만들지 못했습니다: ${createError.message}`);
    ({ data, error } = await storage.getBucket(ID_DOC_BUCKET));
    if (!data) throw new Error(`${ID_DOC_BUCKET} 버킷을 확인하지 못했습니다: ${error?.message || '알 수 없는 오류'}`);
  }
  // public 이 false 라고 확인될 때만 씀
  if (data.public !== false) throw new Error(`${ID_DOC_BUCKET} 버킷이 공개(public)로 되어 있어 쓰지 않습니다. Supabase 의 Storage 에서 비공개로 바꿔 주세요.`);
}

/**
 * 비공개 버킷의 저장소. 모든 메서드는 실패하면 throw.
 * @param storage supabase.storage (테스트에서는 같은 모양의 대역)
 */
export function createIdDocStore(storage) {
  const bucket = () => storage.from(ID_DOC_BUCKET);
  let ensured = null;
  // 버킷 확인은 프로세스당 한 번 (실패는 기억하지 않아 다음 요청에서 다시 시도)
  const ensure = () => {
    ensured ??= ensurePrivateBucket(storage).catch((error) => {
      ensured = null;
      throw error;
    });
    return ensured;
  };

  async function listNames(folder, { foldersOnly = false } = {}) {
    await ensure();
    const names = [];
    for (let offset = 0; ; offset += LIST_PAGE) {
      const { data, error } = await bucket().list(folder, { limit: LIST_PAGE, offset });
      if (error) throw new Error(`파일 목록을 읽지 못했습니다: ${error.message}`);
      for (const entry of data || []) {
        // 폴더는 id 가 null 로 옴
        if (foldersOnly ? entry.id === null : entry.id !== null) names.push(entry.name);
      }
      if (!data || data.length < LIST_PAGE) return names;
    }
  }

  return {
    async upload(path, bytes, contentType) {
      await ensure();
      const { error } = await bucket().upload(path, bytes, { contentType, upsert: false });
      if (error) throw new Error(`파일을 저장하지 못했습니다: ${error.message}`);
    },
    /** 체크인 폴더의 파일 이름들 */
    listFiles: (checkinId) => listNames(checkinFolder(checkinId)),
    /** 폴더가 있는 모든 체크인의 ID */
    async listCheckinIds() {
      const names = await listNames(ROOT_FOLDER, { foldersOnly: true });
      return names.map(Number).filter(Number.isInteger);
    },
    /** 직원이 사진을 볼 5분짜리 주소 */
    async createSignedUrl(path, seconds = SIGNED_URL_SECONDS) {
      await ensure();
      const { data, error } = await bucket().createSignedUrl(path, seconds);
      if (error || !data?.signedUrl) throw new Error(`열람 주소를 만들지 못했습니다: ${error?.message || '알 수 없는 오류'}`);
      return data.signedUrl;
    },
    async remove(paths) {
      if (paths.length === 0) return;
      await ensure();
      const { error } = await bucket().remove(paths);
      if (error) throw new Error(`파일을 지우지 못했습니다: ${error.message}`);
    }
  };
}

function supabaseStorage() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase Storage 가 설정되어 있지 않습니다.');
  // 로컬 서버(DB=개발)가 다른 프로젝트의 Storage 에 쓰지 않도록, DB 와 같은 프로젝트일 때만 씀
  const guard = checkStorageMatchesDatabase(url);
  if (!guard.ok) throw new Error(guard.message);
  return createClient(url, key).storage;
}

let defaultStore = null;

/** 환경 설정으로 만든 저장소 (설정이 없거나 DB 와 다른 프로젝트면 throw) */
export function getIdDocStore() {
  defaultStore ??= createIdDocStore(supabaseStorage());
  return defaultStore;
}

/** getIdDocStore 와 같되, 설정이 없으면 null (파기 작업이 Storage 없는 환경에서도 돌도록) */
export function tryGetIdDocStore() {
  try {
    return getIdDocStore();
  } catch {
    return null;
  }
}
