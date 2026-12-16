import { NextResponse, type NextRequest } from "next/server";
import { applyAuthCookies, clearAuthCookies } from "./lib/http-auth";
import {
  ACCESS_COOKIE,
  LEGACY_SESSION_COOKIE,
  REFRESH_COOKIE,
  refreshAuthSession,
  sessionSecretConfigured,
  verifyAccessToken,
} from "./lib/session";

const AUTH_PAGES = new Set(["/login", "/signup", "/claim"]);
const AUTH_API_ROUTES = new Set(["/api/auth/refresh", "/api/auth/logout"]);

function mergeRequestCookies(
  existingHeader: string | null,
  updates: Record<string, string>,
): string {
  const map = new Map<string, string>();
  if (existingHeader) {
    for (const part of existingHeader.split(";")) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const eq = trimmed.indexOf("=");
      if (eq <= 0) continue;
      map.set(trimmed.slice(0, eq).trim(), trimmed.slice(eq + 1));
    }
  }
  for (const [name, value] of Object.entries(updates)) {
    map.set(name, value);
  }
  map.delete(LEGACY_SESSION_COOKIE);
  return Array.from(map.entries())
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
}

function redirectTo(request: NextRequest, pathname: string, reason?: string) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = reason ? `?reason=${encodeURIComponent(reason)}` : "";
  return NextResponse.redirect(url);
}

/**
 * Auth & silent token-refresh boundary. Runs on every non-asset request.
 *
 * 1. Verifies the short-lived `khata_access` JWT in memory (zero DB hits).
 * 2. When `khata_access` is missing/expired and `khata_refresh` is present,
 *    rotates the refresh token in Neon, extends the 7-day inactivity window,
 *    and forwards the fresh cookies both upstream to the request and back to
 *    the browser.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!sessionSecretConfigured()) {
    if (process.env.NODE_ENV === "production") {
      return new NextResponse(
        "Auth is not configured. Set AUTH_SECRET (32+ chars), then redeploy.",
        { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } },
      );
    }
    if (pathname === "/login") return NextResponse.next();
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Auth is not configured" }, { status: 503 });
    }
    return redirectTo(request, "/login");
  }

  if (AUTH_API_ROUTES.has(pathname)) {
    return NextResponse.next();
  }

  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const session = await verifyAccessToken(accessToken);

  if (session) {
    if (AUTH_PAGES.has(pathname)) {
      return redirectTo(request, "/");
    }
    return NextResponse.next();
  }

  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (refreshToken) {
    const refreshed = await refreshAuthSession(refreshToken);

    if (refreshed.ok) {
      if (AUTH_PAGES.has(pathname)) {
        const res = redirectTo(request, "/");
        applyAuthCookies(res, refreshed.accessToken, refreshed.refreshToken);
        return res;
      }

      const cookieUpdates: Record<string, string> = {
        [ACCESS_COOKIE]: refreshed.accessToken,
      };
      if (refreshed.refreshToken) {
        cookieUpdates[REFRESH_COOKIE] = refreshed.refreshToken;
      }

      const requestHeaders = new Headers(request.headers);
      requestHeaders.set(
        "cookie",
        mergeRequestCookies(request.headers.get("cookie"), cookieUpdates),
      );

      const res = NextResponse.next({ request: { headers: requestHeaders } });
      applyAuthCookies(res, refreshed.accessToken, refreshed.refreshToken);
      return res;
    }

    if (pathname.startsWith("/api/")) {
      const res = NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      clearAuthCookies(res);
      return res;
    }

    if (AUTH_PAGES.has(pathname)) {
      const res = NextResponse.next();
      clearAuthCookies(res);
      return res;
    }

    const reason =
      refreshed.reason === "expired" ||
      refreshed.reason === "revoked" ||
      refreshed.reason === "reused"
        ? "expired"
        : undefined;
    const res = redirectTo(request, "/login", reason);
    clearAuthCookies(res);
    return res;
  }

  if (AUTH_PAGES.has(pathname)) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return redirectTo(request, "/login");
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.png|icon-dev.png|icon.svg|manifest.webmanifest).*)",
  ],
};
