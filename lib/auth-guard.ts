import { unstable_cache } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "./db";
import type { UserRole } from "./generated/prisma/enums";
import {
  ACCESS_COOKIE,
  sessionSecretConfigured,
  verifyAccessToken,
  type AccessTokenPayload,
} from "./session";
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
 * Call at the top of every authenticated page and Server Action.
 * Fails closed when `AUTH_SECRET` is missing, and redirects to `/login` when
 * no valid access token is present.
 */
export async function requireUser(): Promise<AccessTokenPayload> {
  if (!sessionSecretConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Auth is not configured");
    }
    redirect("/login");
  }

  const session = await getSession();
  if (!session) redirect("/login");
  return session;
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
