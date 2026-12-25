import { NextResponse, type NextRequest } from "next/server";
import { clearAuthCookies, isSameOrigin } from "@/lib/http-auth";
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  revokeSessionById,
  revokeSessionByRefreshToken,
  verifyAccessToken,
} from "@/lib/session";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { error: "Forbidden" },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const rawRefresh = request.cookies.get(REFRESH_COOKIE)?.value;
  if (rawRefresh) {
    await revokeSessionByRefreshToken(rawRefresh);
  } else {
    const accessToken = request.cookies.get(ACCESS_COOKIE)?.value;
    const payload = await verifyAccessToken(accessToken);
    if (payload) {
      await revokeSessionById(payload.sessionId, payload.userId);
    }
  }

  const res = NextResponse.json(
    { ok: true },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
  clearAuthCookies(res);
  return res;
}

export const dynamic = "force-dynamic";
