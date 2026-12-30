// 견본용 메모리 DB. 서버를 다시 켜면 처음 데이터로 돌아감
// 실제 DB 로 바꿀 때는 같은 모양의 Prisma 클라이언트를 여기서 내보내면 됨 (service.js·idCardsFlow.js·idDocPurge.js 는 그대로)
import { createMemoryDb } from './demo/memoryDb.js';
import { createSeed } from './demo/seed.js';

// 개발 서버가 코드를 다시 읽어도 체크인이 사라지지 않도록 globalThis 에 둠
globalThis.__demoDb ??= createSeed().then(createMemoryDb);

export const db = await globalThis.__demoDb;
