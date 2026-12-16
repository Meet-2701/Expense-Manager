import { createHash, randomBytes } from "node:crypto";
import {
  REFRESH_GRACE_WINDOW_MS,
  REFRESH_INACTIVITY_TTL_SECONDS,
  createAccessToken,
  isRefreshTokenFormat,
  type UserRole,
} from "./access-token";
import { db } from "./db";
import { isSafeId } from "./validation";

export * from "./access-token";

const SESSION_PRUNE_AGE_MS = 30 * 24 * 60 * 60 * 1000;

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

export function hashRefreshToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export function generateRefreshToken(): string {
  return randomBytes(32).toString("base64url");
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
  if (!isRefreshTokenFormat(rawRefreshToken)) {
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
  if (!isRefreshTokenFormat(rawRefreshToken)) return;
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
