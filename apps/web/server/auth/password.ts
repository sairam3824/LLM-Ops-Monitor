import { randomBytes, scryptSync, timingSafeEqual } from 'crypto';

const SALT_LENGTH = 16;
const KEY_LENGTH = 64;

export function hashPassword(input: string): string {
  const salt = randomBytes(SALT_LENGTH).toString('hex');
  const hash = scryptSync(input, salt, KEY_LENGTH).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(input: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) {
    return false;
  }
  const inputHash = scryptSync(input, salt, KEY_LENGTH);
  const storedHash = Buffer.from(hash, 'hex');
  if (inputHash.length !== storedHash.length) {
    return false;
  }
  return timingSafeEqual(inputHash, storedHash);
}

/** Legacy SHA-256 check for migration from old password hashes. */
export function isLegacySha256(stored: string): boolean {
  return !stored.includes(':') && stored.length === 64;
}
