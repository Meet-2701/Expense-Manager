import { NextResponse, type NextRequest } from "next/server";
import {
  applyAuthCookies,
  buildRedirectUrl,
  clearAuthCookies,
  isSameOrigin,
  safeNextPath,
} from "@/lib/http-auth";
import {
  REFRESH_COOKIE,
  refreshAuthSession,
  sessionSecretConfigured,
} from "@/lib/session";

function isAuthPagePath(path: string): boolean {
  return (
    path === "/login" ||
    path === "/signup" ||
    path === "/claim" ||
    path.startsWith("/login?") ||
    path.startsWith("/signup?") ||
    path.startsWith("/claim?")
  );
}

export async function GET(request: NextRequest) {
  const secFetchDest = request.headers.get("sec-fetch-dest");
  if (secFetchDest && secFetchDest !== "document" && secFetchDest !== "empty") {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const safeNext = safeNextPath(request.nextUrl.searchParams.get("next"));

  if (!sessionSecretConfigured()) {
    return NextResponse.redirect(buildRedirectUrl(request, "/login"), {
      headers: { "Cache-Control": "no-store" },
    });
  }

  const result = await refreshAuthSession(
    request.cookies.get(REFRESH_COOKIE)?.value,
  );

  if (result.ok) {
    const destination = isAuthPagePath(safeNext) ? "/" : safeNext;
    const res = NextResponse.redirect(buildRedirectUrl(request, destination), {
      headers: { "Cache-Control": "no-store" },
    });
    applyAuthCookies(res, result.accessToken, result.refreshToken);
    return res;
  }

  // Only a genuine DB expiry means "7 days inactive"; revoked/reused
  // sessions get the generic signed-out message instead.
  const failDest = isAuthPagePath(safeNext)
    ? safeNext
    : result.reason === "expired"
      ? "/login?reason=expired"
      : result.reason === "revoked" || result.reason === "reused"
        ? "/login?reason=revoked"
        : "/login";

  const res = NextResponse.redirect(buildRedirectUrl(request, failDest), {
    headers: { "Cache-Control": "no-store" },
  });
  clearAuthCookies(res);
  return res;
}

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
