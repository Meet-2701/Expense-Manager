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
 * Deliberately not `$`-separated. Next.js runs every value from `.env.local`
 * through `@next/env`'s expander, which rewrites `$name` to an empty string
 * when `name` is not a real variable — a `$`-delimited hash arrives in the app
 * mangled and the gate silently falls back to "not configured".
 */
export async function hashPasscode(passcode: string): Promise<string> {
  if (!passcode || passcode.length > MAX_PASSWORD_LENGTH) {
    throw new Error(
      `Password must be between 1 and ${MAX_PASSWORD_LENGTH} characters`,
    );
  }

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
  if (!passcode || passcode.length > MAX_PASSWORD_LENGTH || !stored) {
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
    passcode.normalize("NFKC"),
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

export const hashPassword = hashPasscode;
export const verifyPasswordHash = verifyPasscodeHash;

/** True when a legacy PASSCODE_HASH is set for the one-time owner claim flow. */
export function passcodeConfigured(): boolean {
  return /^scrypt[$:]/.test(process.env.PASSCODE_HASH ?? "");
}

/** True when AUTH_SECRET is configured with sufficient entropy (32+ chars). */
export function authConfigured(): boolean {
  const secret = process.env.AUTH_SECRET;
  return Boolean(secret && secret.length >= 32);
}
