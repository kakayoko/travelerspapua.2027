import type { User } from '../types';

export const PBKDF2_ITERATIONS = 100000;
const KEY_BITS = 256;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const len = Math.floor(clean.length / 2);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function getCrypto(): Crypto {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) {
    return globalThis.crypto;
  }
  throw new Error('Web Crypto API is unavailable in this environment.');
}

/**
 * Generates a salted PBKDF2-SHA256 hash using Web Crypto.
 */
export async function hashPassword(
  password: string,
  saltHex?: string
): Promise<{ salt: string; hash: string }> {
  const c = getCrypto();
  const saltBytes = saltHex
    ? hexToBytes(saltHex)
    : c.getRandomValues(new Uint8Array(16));

  const encoder = new TextEncoder();
  const keyMaterial = await c.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const derivedBits = await c.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    KEY_BITS
  );

  return {
    salt: bytesToHex(saltBytes),
    hash: bytesToHex(new Uint8Array(derivedBits)),
  };
}

/**
 * Constant-time password verification against a stored PBKDF2-SHA256 salt & hash.
 */
export async function verifyPassword(
  password: string,
  saltHex?: string,
  expectedHashHex?: string
): Promise<boolean> {
  if (!password || !saltHex || !expectedHashHex) return false;
  try {
    const { hash } = await hashPassword(password, saltHex);
    return timingSafeEqualHex(hash, expectedHashHex);
  } catch {
    return false;
  }
}

/**
 * Finds a user account by username or email (case-insensitive).
 */
export function findUserByIdentifier(users: User[], identifier: string): User | undefined {
  const clean = identifier.trim().toLowerCase();
  if (!clean) return undefined;
  return users.find(
    (u) =>
      (u.username && u.username.toLowerCase() === clean) ||
      u.email.toLowerCase() === clean
  );
}

/**
 * Strips credential hash fields before storing the active session user object.
 */
export function toPublicUser(user: User): User {
  const { passwordHash: _h, passwordSalt: _s, ...safe } = user;
  return safe;
}
