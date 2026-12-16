import { createHash, createHmac, randomBytes } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { db } from "./db";
import type { UserRole } from "./generated/prisma/enums";
import { isSafeId } from "./validation";

export const ACCESS_COOKIE = "khata_access";
export const REFRESH_COOKIE = "khata_refresh";
export const LEGACY_SESSION_COOKIE = "khata_session";

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60; // 15 minutes
export const REFRESH_INACTIVITY_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
export const REFRESH_GRACE_WINDOW_MS = 10_000; // 10s for concurrent requests

const ISSUER = "khata";
const AUDIENCE = "khata-app";
const REFRESH_TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,128}$/;
const SESSION_PRUNE_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export type AccessTokenPayload = {
  userId: string;
  sessionId: string;
  role: UserRole;
};

export type RefreshResult =
  | {
      ok: true;
      accessToken: string;
      refreshToken: string | null;
      userId: string;
      role: UserRole;
      sessionId: string;
    }
  | {
      ok: false;
      reason: "invalid" | "revoked" | "expired" | "reused";
    };

function accessSecretKey(): Uint8Array | null {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) return null;
  // Derive a distinct domain-separated HMAC key so legacy `khata_session` JWTs
  // signed directly with AUTH_SECRET can never verify as access tokens.
  return new Uint8Array(
    createHmac("sha256", secret).update("khata:access-token:v1").digest(),
  );
}

/** True once the operator has configured a 32+ character AUTH_SECRET. */
export function sessionSecretConfigured(): boolean {
  return accessSecretKey() !== null;
}

export function hashRefreshToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export function generateRefreshToken(): string {
  return randomBytes(32).toString("base64url");
}

export async function createAccessToken({
  userId,
  sessionId,
  role,
}: AccessTokenPayload): Promise<string> {
  const key = accessSecretKey();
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
  const key = accessSecretKey();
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

export async function createAuthSession(
  userId: string,
  role: UserRole,
  userAgent?: string | null,
): Promise<{
  accessToken: string;
  refreshToken: string;
  sessionId: string;
  expiresAt: Date;
}> {
  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + REFRESH_INACTIVITY_TTL_SECONDS * 1000,
  );
  const refreshToken = generateRefreshToken();
  const currentTokenHash = hashRefreshToken(refreshToken);

  const session = await db.refreshSession.create({
    data: {
      userId,
      currentTokenHash,
      lastActivityAt: now,
      expiresAt,
      userAgent: userAgent ? userAgent.slice(0, 256) : null,
    },
    select: { id: true },
  });

  // Prune stale sessions for this user opportunistically to keep table small.
  const pruneCutoff = new Date(now.getTime() - SESSION_PRUNE_AGE_MS);
  void db.refreshSession
    .deleteMany({
      where: {
        userId,
        OR: [
          { expiresAt: { lt: pruneCutoff } },
          { revokedAt: { lt: pruneCutoff } },
        ],
      },
    })
    .catch(() => {});

  const accessToken = await createAccessToken({
    userId,
    sessionId: session.id,
    role,
  });

  return { accessToken, refreshToken, sessionId: session.id, expiresAt };
}

export async function refreshAuthSession(
  rawRefreshToken: string | undefined,
): Promise<RefreshResult> {
  if (!rawRefreshToken || !REFRESH_TOKEN_PATTERN.test(rawRefreshToken)) {
    return { ok: false, reason: "invalid" };
  }

  const incomingHash = hashRefreshToken(rawRefreshToken);
  const session = await db.refreshSession.findFirst({
    where: {
      OR: [
        { currentTokenHash: incomingHash },
        { previousTokenHash: incomingHash },
      ],
    },
    select: {
      id: true,
      userId: true,
      currentTokenHash: true,
      previousTokenHash: true,
      rotatedAt: true,
      expiresAt: true,
      revokedAt: true,
      user: { select: { id: true, role: true } },
    },
  });

  if (!session) {
    return { ok: false, reason: "invalid" };
  }

  if (session.revokedAt !== null) {
    return { ok: false, reason: "revoked" };
  }

  const now = new Date();
  if (session.expiresAt <= now) {
    await db.refreshSession.updateMany({
      where: { id: session.id, revokedAt: null },
      data: { revokedAt: now },
    });
    return { ok: false, reason: "expired" };
  }

  if (session.currentTokenHash === incomingHash) {
    const newRefreshToken = generateRefreshToken();
    const newHash = hashRefreshToken(newRefreshToken);
    const newExpiresAt = new Date(
      now.getTime() + REFRESH_INACTIVITY_TTL_SECONDS * 1000,
    );

    const updated = await db.refreshSession.updateMany({
      where: {
        id: session.id,
        currentTokenHash: incomingHash,
        revokedAt: null,
        expiresAt: { gt: now },
      },
      data: {
        previousTokenHash: incomingHash,
        currentTokenHash: newHash,
        rotatedAt: now,
        lastActivityAt: now,
        expiresAt: newExpiresAt,
      },
    });

    if (updated.count === 1) {
      const accessToken = await createAccessToken({
        userId: session.user.id,
        sessionId: session.id,
        role: session.user.role,
      });
      return {
        ok: true,
        accessToken,
        refreshToken: newRefreshToken,
        userId: session.user.id,
        role: session.user.role,
        sessionId: session.id,
      };
    }

    // Lost a concurrent rotation race; check if we are within the 10s grace window.
    const latest = await db.refreshSession.findUnique({
      where: { id: session.id },
      select: {
        previousTokenHash: true,
        rotatedAt: true,
        revokedAt: true,
        expiresAt: true,
      },
    });

    if (
      latest &&
      latest.revokedAt === null &&
      latest.expiresAt > now &&
      latest.previousTokenHash === incomingHash &&
      latest.rotatedAt !== null &&
      now.getTime() - latest.rotatedAt.getTime() <= REFRESH_GRACE_WINDOW_MS
    ) {
      const accessToken = await createAccessToken({
        userId: session.user.id,
        sessionId: session.id,
        role: session.user.role,
      });
      return {
        ok: true,
        accessToken,
        refreshToken: null,
        userId: session.user.id,
        role: session.user.role,
        sessionId: session.id,
      };
    }

    if (latest && latest.expiresAt <= now) {
      return { ok: false, reason: "expired" };
    }
    return { ok: false, reason: "revoked" };
  }

  // Incoming token matched previousTokenHash.
  if (
    session.rotatedAt !== null &&
    now.getTime() - session.rotatedAt.getTime() <= REFRESH_GRACE_WINDOW_MS
  ) {
    // Benign concurrent browser request (e.g. parallel prefetch/navigation).
    const accessToken = await createAccessToken({
      userId: session.user.id,
      sessionId: session.id,
      role: session.user.role,
    });
    return {
      ok: true,
      accessToken,
      refreshToken: null,
      userId: session.user.id,
      role: session.user.role,
      sessionId: session.id,
    };
  }

  // Reuse of a rotated token outside the grace window indicates theft -> revoke.
  await db.refreshSession.updateMany({
    where: { id: session.id, revokedAt: null },
    data: { revokedAt: now },
  });
  return { ok: false, reason: "reused" };
}

export async function revokeSessionById(
  sessionId: string,
  userId?: string,
): Promise<void> {
  if (!isSafeId(sessionId)) return;
  await db.refreshSession.updateMany({
    where: userId
      ? { id: sessionId, userId, revokedAt: null }
      : { id: sessionId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function revokeSessionByRefreshToken(
  rawRefreshToken: string | undefined,
): Promise<void> {
  if (!rawRefreshToken || !REFRESH_TOKEN_PATTERN.test(rawRefreshToken)) return;
  const incomingHash = hashRefreshToken(rawRefreshToken);
  await db.refreshSession.updateMany({
    where: {
      revokedAt: null,
      OR: [
        { currentTokenHash: incomingHash },
        { previousTokenHash: incomingHash },
      ],
    },
    data: { revokedAt: new Date() },
  });
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  if (!isSafeId(userId)) return;
  await db.refreshSession.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
