import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth-guard";
import { db } from "@/lib/db";
import { applyAuthCookies, clearAuthCookies } from "@/lib/http-auth";
import {
  REFRESH_COOKIE,
  isRefreshTokenFormat,
  refreshAuthSession,
} from "@/lib/session";

async function healthResponse(userId: string) {
  try {
    const [entries, categories] = await Promise.all([
      db.entry.count({ where: { userId, deletedAt: null } }),
      db.category.count(),
    ]);

    return NextResponse.json({
      status: "ok",
      database: "reachable",
      entries,
      categories,
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        database: "unreachable",
        message:
          process.env.NODE_ENV === "production"
            ? "Database unreachable"
            : error instanceof Error
              ? error.message
              : "unknown error",
      },
      { status: 500 },
    );
  }
}

/**
 * Liveness + database round-trip, scoped to the authenticated user.
 */
export async function GET(request: NextRequest) {
  const session = await getSession();
  if (session) {
    return healthResponse(session.userId);
  }

  const rawRefresh = request.cookies.get(REFRESH_COOKIE)?.value;
  if (isRefreshTokenFormat(rawRefresh)) {
    const refreshed = await refreshAuthSession(rawRefresh);
    if (!refreshed.ok) {
      const res = NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      clearAuthCookies(res);
      return res;
    }

    const res = await healthResponse(refreshed.userId);
    applyAuthCookies(res, refreshed.accessToken, refreshed.refreshToken);
    return res;
  }

  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

// The ledger is live data: never prerender or cache it.
export const dynamic = "force-dynamic";
