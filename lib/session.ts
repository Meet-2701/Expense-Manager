import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "khata_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

const ISSUER = "khata";
const AUDIENCE = "khata-app";

function secretKey(): Uint8Array | null {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) return null;
  return new TextEncoder().encode(secret);
}

/** True once the operator has set a long enough AUTH_SECRET. */
export function sessionSecretConfigured(): boolean {
  return secretKey() !== null;
}

export async function createSessionToken(): Promise<string> {
  const key = secretKey();
  if (!key) throw new Error("AUTH_SECRET must be set (32+ characters)");

  return new SignJWT({ scope: "ledger" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject("owner")
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(key);
}

export async function verifySessionToken(
  token: string | undefined,
): Promise<boolean> {
  const key = secretKey();
  if (!key || !token) return false;

  try {
    await jwtVerify(token, key, { issuer: ISSUER, audience: AUDIENCE });
    return true;
  } catch {
    return false;
  }
}
