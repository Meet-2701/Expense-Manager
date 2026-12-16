import type { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  LEGACY_SESSION_COOKIE,
  REFRESH_COOKIE,
  accessCookieOptions,
  expiredCookieOptions,
  refreshCookieOptions,
} from "./access-token";

export function getPublicOrigin(request: NextRequest): string {
  const forwardedHost = request.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  const host = forwardedHost || request.headers.get("host");
  if (!host) return request.nextUrl.origin;

  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    ?.replace(/:$/, "");
  const proto = forwardedProto
    ? `${forwardedProto}:`
    : request.nextUrl.protocol;

  try {
    return new URL(`${proto}//${host}`).origin;
  } catch {
    return request.nextUrl.origin;
  }
}

export function buildRedirectUrl(
  request: NextRequest,
  pathWithSearch: string,
): URL {
  return new URL(pathWithSearch, getPublicOrigin(request));
}

export function safeNextPath(raw: string | null): string {
  if (!raw) return "/";
  if (!raw.startsWith("/") || raw.startsWith("//")) return "/";
  if (raw.includes("\\") || /[\x00-\x1f\x7f]/.test(raw)) return "/";
  if (raw === "/api/auth" || raw.startsWith("/api/auth/")) return "/";

  try {
    const parsed = new URL(raw, "https://khata.invalid");
    if (parsed.origin !== "https://khata.invalid") return "/";
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return "/";
  }
}

export function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).origin === getPublicOrigin(request);
    } catch {
      return false;
    }
  }

  return request.headers.get("sec-fetch-site") === "same-origin";
}

export function clearAuthCookies(response: NextResponse): void {
  const expired = expiredCookieOptions();
  response.cookies.set(ACCESS_COOKIE, "", expired);
  response.cookies.set(REFRESH_COOKIE, "", expired);
  response.cookies.set(LEGACY_SESSION_COOKIE, "", expired);
}

export function applyAuthCookies(
  response: NextResponse,
  accessToken: string,
  refreshToken: string | null,
): void {
  response.cookies.set(ACCESS_COOKIE, accessToken, accessCookieOptions());
  if (refreshToken) {
    response.cookies.set(REFRESH_COOKIE, refreshToken, refreshCookieOptions());
  }
  response.cookies.set(LEGACY_SESSION_COOKIE, "", expiredCookieOptions());
}
