import { SignJWT, jwtVerify } from "jose";
import { isSafeId } from "./validation";

export const ACCESS_COOKIE = "khata_access";
export const REFRESH_COOKIE = "khata_refresh";
export const LEGACY_SESSION_COOKIE = "khata_session";

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60; // 15 minutes
export const REFRESH_INACTIVITY_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
export const REFRESH_GRACE_WINDOW_MS = 10_000; // 10s for concurrent requests
export const REFRESH_TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,128}$/;

const ISSUER = "khata";
const AUDIENCE = "khata-app";
const encoder = new TextEncoder();

export type UserRole = "owner" | "member";

export type AccessTokenPayload = {
  userId: string;
  sessionId: string;
  role: UserRole;
};

/**
 * Derives a domain-separated 32-byte HMAC-SHA256 key via Web Crypto so both
 * Edge (`proxy.ts`) and Node runtimes produce and verify identical keys without
 * importing `node:crypto`.
 */
async function accessSecretKey(): Promise<Uint8Array | null> {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) return null;

  const hmacKey = await globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const derived = await globalThis.crypto.subtle.sign(
    "HMAC",
    hmacKey,
    encoder.encode("khata:access-token:v1"),
  );
  return new Uint8Array(derived);
}

/** True once the operator has configured a 32+ character AUTH_SECRET. */
export function sessionSecretConfigured(): boolean {
  const secret = process.env.AUTH_SECRET;
  return Boolean(secret && secret.length >= 32);
}

export function isRefreshTokenFormat(
  token: string | undefined,
): token is string {
  return typeof token === "string" && REFRESH_TOKEN_PATTERN.test(token);
}

export async function createAccessToken({
  userId,
  sessionId,
  role,
}: AccessTokenPayload): Promise<string> {
  const key = await accessSecretKey();
  if (!key) throw new Error("AUTH_SECRET must be set (32+ characters)");

  return new SignJWT({ typ: "access", sid: sessionId, role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(key);
}

export async function verifyAccessToken(
  token: string | undefined,
): Promise<AccessTokenPayload | null> {
  const key = await accessSecretKey();
  if (!key || !token) return null;

  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
      issuer: ISSUER,
      audience: AUDIENCE,
    });

    const userId = payload.sub;
    const sessionId = payload.sid;
    const role = payload.role;

    if (
      payload.typ !== "access" ||
      !isSafeId(userId) ||
      !isSafeId(sessionId) ||
      (role !== "owner" && role !== "member")
    ) {
      return null;
    }

    return { userId, sessionId, role };
  } catch {
    return null;
  }
}

export function accessCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ACCESS_TOKEN_TTL_SECONDS,
  };
}

export function refreshCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: REFRESH_INACTIVITY_TTL_SECONDS,
  };
}

export function expiredCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
}
