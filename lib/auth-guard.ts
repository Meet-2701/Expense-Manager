import { unstable_cache } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import {
  ACCESS_COOKIE,
  LEGACY_SESSION_COOKIE,
  REFRESH_COOKIE,
  accessCookieOptions,
  expiredCookieOptions,
  isRefreshTokenFormat,
  refreshCookieOptions,
  sessionSecretConfigured,
  verifyAccessToken,
  type AccessTokenPayload,
  type UserRole,
} from "./access-token";
import { db } from "./db";
import { refreshAuthSession } from "./session";
import { isSafeId } from "./validation";

export type UserProfile = {
  id: string;
  name: string;
  email: string | null;
  role: UserRole;
};

/**
 * Memoized per React render pass. Reads the short-lived `khata_access` JWT
 * cookie and verifies its signature/claims.
 */
export const getSession = cache(async (): Promise<AccessTokenPayload | null> => {
  if (!sessionSecretConfigured()) return null;
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  return verifyAccessToken(token);
});

/**
 * Call at the top of every authenticated page. If the short-lived access
 * cookie has expired while a refresh cookie is still present, redirects through
 * `/api/auth/refresh` (Node handler) so tokens rotate transparently.
 */
export async function requireUser(): Promise<AccessTokenPayload> {
  if (!sessionSecretConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Auth is not configured");
    }
    redirect("/login");
  }

  const session = await getSession();
  if (session) return session;

  const rawRefresh = (await cookies()).get(REFRESH_COOKIE)?.value;
  if (isRefreshTokenFormat(rawRefresh)) {
    redirect("/api/auth/refresh?next=%2F");
  }
  redirect("/login");
}

/**
 * Call at the top of every authenticated Server Action (`POST`). Rotates an
 * expired access token inline via `cookies().set()` so in-flight form mutations
 * succeed seamlessly without losing submitted data.
 */
export async function requireUserForAction(): Promise<AccessTokenPayload> {
  if (!sessionSecretConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Auth is not configured");
    }
    redirect("/login");
  }

  const session = await getSession();
  if (session) return session;

  const store = await cookies();
  const rawRefresh = store.get(REFRESH_COOKIE)?.value;
  if (isRefreshTokenFormat(rawRefresh)) {
    const refreshed = await refreshAuthSession(rawRefresh);
    if (refreshed.ok) {
      store.set(ACCESS_COOKIE, refreshed.accessToken, accessCookieOptions());
      if (refreshed.refreshToken) {
        store.set(REFRESH_COOKIE, refreshed.refreshToken, refreshCookieOptions());
      }
      store.set(LEGACY_SESSION_COOKIE, "", expiredCookieOptions());
      return {
        userId: refreshed.userId,
        sessionId: refreshed.sessionId,
        role: refreshed.role,
      };
    }

    const expired = expiredCookieOptions();
    store.set(ACCESS_COOKIE, "", expired);
    store.set(REFRESH_COOKIE, "", expired);
    store.set(LEGACY_SESSION_COOKIE, "", expired);

    const expiredReason =
      refreshed.reason === "expired" ||
      refreshed.reason === "revoked" ||
      refreshed.reason === "reused";
    redirect(expiredReason ? "/login?reason=expired" : "/login");
  }

  redirect("/login");
}

export function getUserProfile(userId: string): Promise<UserProfile | null> {
  if (!isSafeId(userId)) return Promise.resolve(null);
  return unstable_cache(
    async () =>
      db.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true, email: true, role: true },
      }),
    ["user-profile", userId],
    { tags: [`user:${userId}`], revalidate: 300 },
  )();
}
