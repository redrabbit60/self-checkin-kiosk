// 비밀번호 해시 (scrypt + 무작위 솔트)
// 저장 형식: scrypt$N$r$p$<salt hex>$<hash hex>
// 계산 비용(N·r·p)을 올리면, 다음 로그인 때 새 값으로 다시 저장하도록 needsRehash 로 알림
import crypto from 'node:crypto';

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;
const SALT_BYTES = 16;

function scryptAsync(password, salt, keyLength, options) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, keyLength, options, (err, key) => (err ? reject(err) : resolve(key)));
  });
}

function safeEqualHex(aHex, bHex) {
  const a = Buffer.from(aHex, 'hex');
  const b = Buffer.from(bHex, 'hex');
  return a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
}

export async function hashPassword(password) {
  const salt = crypto.randomBytes(SALT_BYTES);
  const key = await scryptAsync(String(password), salt, KEY_LENGTH, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P });
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString('hex')}$${key.toString('hex')}`;
}

/**
 * @returns {Promise<{ valid: boolean, needsRehash: boolean }>}
 */
export async function verifyPassword(password, stored) {
  if (typeof stored !== 'string' || !stored) return { valid: false, needsRehash: false };

  if (stored.startsWith('scrypt$')) {
    const [, n, r, p, saltHex, keyHex] = stored.split('$');
    const N = parseInt(n, 10);
    const R = parseInt(r, 10);
    const P = parseInt(p, 10);
    const isHex = (v) => typeof v === 'string' && v.length > 0 && v.length % 2 === 0 && /^[0-9a-f]+$/i.test(v);
    if (!isHex(saltHex) || !isHex(keyHex) || ![N, R, P].every(Number.isFinite)) return { valid: false, needsRehash: false };

    const key = await scryptAsync(String(password), Buffer.from(saltHex, 'hex'), keyHex.length / 2, { N, r: R, p: P });
    const valid = safeEqualHex(key.toString('hex'), keyHex);
    const outdated = N !== SCRYPT_N || R !== SCRYPT_R || P !== SCRYPT_P;
    return { valid, needsRehash: valid && outdated };
  }

  return { valid: false, needsRehash: false };
}
