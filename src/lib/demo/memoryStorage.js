// supabase.storage 와 같은 모양의 메모리 저장소 (견본용). idDocStorage.js 가 쓰는 메서드만 있음
export function createMemoryStorage() {
  const buckets = new Map(); // 이름 → { public, files: Map(경로 → 바이트) }
  const missing = { data: null, error: { statusCode: '404', message: 'Bucket not found' } };

  return {
    getBucket: async (name) => (buckets.has(name) ? { data: { name, public: buckets.get(name).public }, error: null } : missing),
    createBucket: async (name, options) => {
      buckets.set(name, { public: options.public, files: new Map() });
      return { error: null };
    },
    from(name) {
      const { files } = buckets.get(name);
      return {
        async list(folder, { limit, offset }) {
          const entries = new Map();
          for (const path of files.keys()) {
            if (!path.startsWith(`${folder}/`)) continue;
            const [head, ...rest] = path.slice(folder.length + 1).split('/');
            entries.set(head, { name: head, id: rest.length > 0 ? null : path });
          }
          return { data: [...entries.values()].slice(offset, offset + limit), error: null };
        },
        async upload(path, bytes) {
          if (files.has(path)) return { error: { statusCode: '409', message: 'already exists' } };
          files.set(path, bytes);
          return { error: null };
        },
        async remove(paths) {
          paths.forEach((path) => files.delete(path));
          return { error: null };
        },
        createSignedUrl: async () => ({ data: null, error: { message: '메모리 저장소에는 열람 주소가 없습니다' } })
      };
    }
  };
}
