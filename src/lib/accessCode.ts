import { slugify } from '../types/saas';

const PASS_ALPHABET = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function normalizeLoginName(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, '');
}

export function normalizeSlugInput(raw: string): string {
  return slugify(raw.trim());
}

/**
 * Computes SHA-256 hex digest using Web Crypto API.
 */
export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Builds the non-listable document ID hash from exact slug + login + password.
 * Passwords are never stored in plaintext inside Firestore.
 */
export async function buildFullCredentialHash(
  slug: string,
  login: string,
  password: string,
): Promise<string> {
  const canonical = `AUTH:${normalizeSlugInput(slug)}:${normalizeLoginName(login)}:${password.trim()}`;
  return sha256Hex(canonical);
}

/**
 * Derives a 256-bit PBKDF2-HMAC-SHA256 hex digest (100,000 iterations)
 * for Super Admin login + password verification. Matches Node's pbkdf2Sync on server.ts.
 */
export async function buildSuperAdminCredentialHash(
  login: string,
  password: string,
): Promise<string> {
  const cleanLogin = normalizeLoginName(login);
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(password.trim()),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: enc.encode(`qrinova-superadmin-v1:${cleanLogin}`),
      iterations: 100000,
    },
    baseKey,
    256,
  );
  return Array.from(new Uint8Array(derivedBits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Generates a cryptographically random 256-bit hex session key.
 */
export function generateSessionKey(): string {
  const arr = new Uint8Array(32);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function randomFrom(alphabet: string, length: number): string {
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[arr[i] % alphabet.length];
  }
  return out;
}

/**
 * Generates a readable, strong password for newly provisioned restaurant logins.
 */
export function generatePassword(length = 10): string {
  return `${randomFrom(PASS_ALPHABET, length - 2)}${randomFrom('23456789', 2)}`;
}
