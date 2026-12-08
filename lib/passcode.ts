import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

function scryptAsync(
  password: string,
  salt: Buffer,
  keyLength: number,
  options: { N: number; r: number; p: number },
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, options, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

const N = 16_384;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;

/**
 * Stored format: `scrypt:N:r:p:saltBase64:keyBase64`.
 *
 * Deliberately not `$`-separated. Next.js runs every value from `.env.local`
 * through `@next/env`'s expander, which rewrites `$name` to an empty string
 * when `name` is not a real variable — a `$`-delimited hash arrives in the app
 * mangled and the gate silently falls back to "not configured".
 * Only a hash ever leaves the operator's machine.
 */
export async function hashPasscode(passcode: string): Promise<string> {
  const salt = randomBytes(16);
  const key = (await scryptAsync(passcode.normalize("NFKC"), salt, KEY_LENGTH, {
    N,
    r: R,
    p: P,
  })) as Buffer;

  return [
    "scrypt",
    N,
    R,
    P,
    salt.toString("base64"),
    key.toString("base64"),
  ].join(":");
}

export async function verifyPasscodeHash(
  passcode: string,
  stored: string | undefined,
): Promise<boolean> {
  if (!stored) return false;

  // Accept the legacy `$` separator too, so an older hash still verifies.
  const parts = stored.split(/[$:]/);
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;

  const [, n, r, p, saltB64, keyB64] = parts;
  const salt = Buffer.from(saltB64, "base64");
  const expected = Buffer.from(keyB64, "base64");
  if (salt.length === 0 || expected.length === 0) return false;

  const actual = (await scryptAsync(passcode.normalize("NFKC"), salt, expected.length, {
    N: Number(n),
    r: Number(r),
    p: Number(p),
  })) as Buffer;

  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** The gate is live only when both the passcode hash and the JWT secret exist. */
export function authConfigured(): boolean {
  const hash = process.env.PASSCODE_HASH;
  const secret = process.env.AUTH_SECRET;
  return /^scrypt[$:]/.test(hash ?? "") && Boolean(secret && secret.length >= 32);
}
