import { NextResponse, type NextRequest } from "next/server";
import { authConfigured } from "./lib/passcode";
import { SESSION_COOKIE, verifySessionToken } from "./lib/session";

/**
 * The passcode gate. Runs on every request except static assets.
 *
 * Fail closed in production: an app with no configured passcode must not be
 * readable by anyone with the URL. Locally, an unconfigured gate steps aside
 * so `npm run dev` works before secrets exist.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const configured = authConfigured();

  if (!configured) {
    if (process.env.NODE_ENV === "production") {
      return new NextResponse(
        "Auth is not configured. Set PASSCODE_HASH and AUTH_SECRET, then redeploy.",
        { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } },
      );
    }
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const signedIn = await verifySessionToken(token);

  if (pathname === "/login") {
    if (!signedIn) return NextResponse.next();
    const home = request.nextUrl.clone();
    home.pathname = "/";
    home.search = "";
    return NextResponse.redirect(home);
  }

  if (signedIn) return NextResponse.next();

  const login = request.nextUrl.clone();
  login.pathname = "/login";
  login.search = "";
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.png|icon.svg|manifest.webmanifest).*)"],
};
