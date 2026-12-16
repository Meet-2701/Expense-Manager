import type { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  LEGACY_SESSION_COOKIE,
  REFRESH_COOKIE,
  accessCookieOptions,
  expiredCookieOptions,
  refreshCookieOptions,
} from "./session";

export function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (origin) {
    let originUrl: URL;
    try {
      originUrl = new URL(origin);
    } catch {
      return false;
    }

    const forwardedHost = request.headers
      .get("x-forwarded-host")
      ?.split(",")[0]
      ?.trim();
    const expectedHost = forwardedHost || request.headers.get("host");
    if (!expectedHost || originUrl.host !== expectedHost) {
      return false;
    }

    const forwardedProto = request.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      ?.trim();
    const expectedProto = forwardedProto
      ? `${forwardedProto}:`
      : request.nextUrl.protocol;

    return originUrl.protocol === expectedProto;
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
