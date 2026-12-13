import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ID_DOC_BUCKET, SIGNED_URL_SECONDS, checkinFolder, createIdDocStore, ensurePrivateBucket, newPhotoName, newSignatureName } from './idDocStorage.js';

// supabase.storage 의 대역: 버킷 하나와 그 안의 파일
function fakeStorage({ bucket = null, files = {} } = {}) {
  const log = { created: [], removed: [], signed: [], uploads: [] };
  const state = { bucket };
  return {
    log,
    getBucket: async () => (state.bucket ? { data: state.bucket, error: null } : { data: null, error: { statusCode: '404', message: 'Bucket not found' } }),
    createBucket: async (name, options) => {
      log.created.push([name, options]);
      state.bucket = { name, public: options.public };
      return { error: null };
    },
    from(name) {
      assert.equal(name, ID_DOC_BUCKET);
      return {
        list: async (folder, { limit, offset }) => ({ data: (files[folder] || []).slice(offset, offset + limit), error: null }),
        upload: async (path, bytes, options) => {
          log.uploads.push([path, options]);
          return { error: null };
        },
        remove: async (paths) => {
          log.removed.push(...paths);
          return { error: null };
        },
        createSignedUrl: async (path, seconds) => {
          log.signed.push([path, seconds]);
          return { data: { signedUrl: `https://x/${path}` }, error: null };
        }
      };
    }
  };
}

test('버킷이 없으면 비공개로 만듦', async () => {
  const storage = fakeStorage();
  await ensurePrivateBucket(storage);
  assert.deepEqual(storage.log.created, [[ID_DOC_BUCKET, { public: false }]]);
});

test('버킷이 공개로 되어 있으면 쓰지 않음 (저장은 throw, 파일은 올라가지 않음)', async () => {
  const storage = fakeStorage({ bucket: { name: ID_DOC_BUCKET, public: true } });
  await assert.rejects(ensurePrivateBucket(storage), /공개/);
  const store = createIdDocStore(storage);
  await assert.rejects(store.upload('checkins/1/a.jpg', Buffer.from('x'), 'image/jpeg'), /공개/);
  assert.equal(storage.log.uploads.length, 0);
});

test('저장·열람 주소·삭제: 덮어쓰기 없이 올리고, 열람 주소는 5분', async () => {
  const storage = fakeStorage({ bucket: { name: ID_DOC_BUCKET, public: false } });
  const store = createIdDocStore(storage);
  await store.upload('checkins/1/a.jpg', Buffer.from('x'), 'image/jpeg');
  assert.deepEqual(storage.log.uploads, [['checkins/1/a.jpg', { contentType: 'image/jpeg', upsert: false }]]);
  assert.equal(await store.createSignedUrl('checkins/1/a.jpg'), 'https://x/checkins/1/a.jpg');
  assert.deepEqual(storage.log.signed, [['checkins/1/a.jpg', 300]]);
  assert.equal(SIGNED_URL_SECONDS, 300);
  await store.remove([]);
  assert.deepEqual(storage.log.removed, []);
  await store.remove(['checkins/1/a.jpg']);
  assert.deepEqual(storage.log.removed, ['checkins/1/a.jpg']);
});

test('목록: 파일은 파일만, 폴더 목록은 폴더(id 가 null)만, 1000개씩 끝까지 읽음', async () => {
  const folders = Array.from({ length: 1500 }, (_, i) => ({ id: null, name: String(i + 1) }));
  const storage = fakeStorage({
    bucket: { name: ID_DOC_BUCKET, public: false },
    files: { checkins: [...folders, { id: 'x', name: 'stray.txt' }], 'checkins/5': [{ id: 'a', name: 'a.jpg' }, { id: null, name: 'sub' }] }
  });
  const store = createIdDocStore(storage);
  const ids = await store.listCheckinIds();
  assert.equal(ids.length, 1500);
  assert.equal(ids[1499], 1500);
  assert.deepEqual(await store.listFiles(5), ['a.jpg']);
});

test('경로와 파일 이름', () => {
  assert.equal(checkinFolder(12), 'checkins/12');
  assert.equal(newPhotoName('passport', 2, 'jpg', 'abcdef0123456789'), 'passport-2-abcdef0123456789.jpg');
  assert.match(newPhotoName('passport', 0, 'png'), /^passport-0-[0-9a-f]{16}\.png$/);
  assert.match(newSignatureName(), /^signature-[0-9a-f]{16}\.png$/);
});
