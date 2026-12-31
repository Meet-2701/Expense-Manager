import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { MAX_PASSWORD_LENGTH } from "./validation";

export { MAX_PASSWORD_LENGTH };

/**
 * Valid scrypt hash used for constant-time password verification when an email
 * does not match any user row, preventing email-enumeration timing side-channels.
 */
export const DUMMY_PASSWORD_HASH =
  "scrypt:16384:8:1:DddG4ASmaGtuO+Vl2qh3rQ==:Fmi/thKFxXZfFsOHep0Ucjj02Al/90z9WYoqvoORchXhnttedVWFd/CsGMqqmpPi4Sq63ryjtyStR7Yp0ctAEg==";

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
 * Uses `:` rather than `$` so env loaders that expand `$name` cannot mangle
 * stored hashes.
 */
export async function hashPassword(password: string): Promise<string> {
  if (!password || password.length > MAX_PASSWORD_LENGTH) {
    throw new Error(
      `Password must be between 1 and ${MAX_PASSWORD_LENGTH} characters`,
    );
  }

  const salt = randomBytes(16);
  const key = (await scryptAsync(password.normalize("NFKC"), salt, KEY_LENGTH, {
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

export async function verifyPasswordHash(
  password: string,
  stored: string | undefined,
): Promise<boolean> {
  if (!password || password.length > MAX_PASSWORD_LENGTH || !stored) {
    return false;
  }

  // Accept the legacy `$` separator too, so an older hash still verifies.
  const parts = stored.split(/[$:]/);
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;

  const [, n, r, p, saltB64, keyB64] = parts;
  const nVal = Number(n);
  const rVal = Number(r);
  const pVal = Number(p);
  if (
    !Number.isSafeInteger(nVal) ||
    !Number.isSafeInteger(rVal) ||
    !Number.isSafeInteger(pVal) ||
    nVal <= 1 ||
    rVal <= 0 ||
    pVal <= 0
  ) {
    return false;
  }

  const salt = Buffer.from(saltB64, "base64");
  const expected = Buffer.from(keyB64, "base64");
  if (salt.length === 0 || expected.length === 0) return false;

  const actual = (await scryptAsync(
    password.normalize("NFKC"),
    salt,
    expected.length,
    {
      N: nVal,
      r: rVal,
      p: pVal,
    },
  )) as Buffer;

  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
