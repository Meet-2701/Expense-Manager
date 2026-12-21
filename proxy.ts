import { NextResponse, type NextRequest } from "next/server";
import {
  ACCESS_COOKIE,
  LEGACY_SESSION_COOKIE,
  REFRESH_COOKIE,
  isRefreshTokenFormat,
  sessionSecretConfigured,
  verifyAccessToken,
} from "./lib/access-token";
import { buildRedirectUrl, clearAuthCookies } from "./lib/http-auth";

const AUTH_PAGES = new Set(["/login", "/signup", "/claim"]);
const AUTH_API_ROUTES = new Set(["/api/auth/refresh", "/api/auth/logout"]);

/**
 * Stateless Edge-safe auth gate. Imports zero Node/pg/Prisma modules so
 * Netlify Edge Functions and Next.js middleware bundle cleanly.
 *
 * 1. Verifies `khata_access` JWT in memory via Web Crypto + `jose`.
 * 2. When `khata_access` is missing/expired and a valid-format `khata_refresh`
 *    cookie exists:
 *    - `GET`/`HEAD` page requests redirect to `/api/auth/refresh?next=...`
 *      (Node runtime) which rotates the refresh token in Neon and sets cookies.
 *    - `POST` (Server Actions) and `/api/*` pass through to Node handlers
 *      (`requireUserForAction` / route handlers) which rotate cookies inline.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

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
    return NextResponse.redirect(buildRedirectUrl(request, "/login"));
  }

  if (AUTH_API_ROUTES.has(pathname)) {
    return NextResponse.next();
  }

  const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
  const session = await verifyAccessToken(accessToken);

  if (session) {
    if (AUTH_PAGES.has(pathname)) {
      return NextResponse.redirect(buildRedirectUrl(request, "/"));
    }
    // Forward the current path so requireUser() can preserve the
    // destination (e.g. /add) through a refresh redirect instead of
    // dumping the user at "/" and losing any half-filled form.
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-khata-path", `${pathname}${search}`);
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (isRefreshTokenFormat(refreshToken)) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.next();
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return NextResponse.next();
    }
    const nextTarget = encodeURIComponent(`${pathname}${search}`);
    return NextResponse.redirect(
      buildRedirectUrl(request, `/api/auth/refresh?next=${nextTarget}`),
    );
  }

  const hasStaleCookie = Boolean(
    accessToken ||
      refreshToken ||
      request.cookies.get(LEGACY_SESSION_COOKIE)?.value,
  );

  if (AUTH_PAGES.has(pathname)) {
    const res = NextResponse.next();
    if (hasStaleCookie) clearAuthCookies(res);
    return res;
  }

  if (pathname.startsWith("/api/")) {
    const res = NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (hasStaleCookie) clearAuthCookies(res);
    return res;
  }

  const res = NextResponse.redirect(buildRedirectUrl(request, "/login"));
  if (hasStaleCookie) clearAuthCookies(res);
  return res;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.png|icon-dev.png|icon.svg|manifest.webmanifest).*)",
  ],
};
