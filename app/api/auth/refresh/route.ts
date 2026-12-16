import { NextResponse, type NextRequest } from "next/server";
import {
  applyAuthCookies,
  clearAuthCookies,
  isSameOrigin,
} from "@/lib/http-auth";
import {
  REFRESH_COOKIE,
  refreshAuthSession,
  sessionSecretConfigured,
} from "@/lib/session";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!sessionSecretConfigured()) {
    return NextResponse.json(
      { error: "Auth is not configured" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  const rawRefresh = request.cookies.get(REFRESH_COOKIE)?.value;
  const result = await refreshAuthSession(rawRefresh);

  if (!result.ok) {
    const res = NextResponse.json(
      { ok: false, reason: result.reason },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
    clearAuthCookies(res);
    return res;
  }

  const res = NextResponse.json(
    { ok: true },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
  applyAuthCookies(res, result.accessToken, result.refreshToken);
  return res;
}

export const dynamic = "force-dynamic";
