"use server";

import { updateTag } from "next/cache";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  authenticateUser,
  changeUserPassword,
  claimOwnerAccount,
  registerMember,
} from "@/lib/auth";
import { getSession, requireUserForAction } from "@/lib/auth-guard";
import { passcodeConfigured } from "@/lib/passcode";
import {
  clearRateLimit,
  getClientIp,
  hashRateLimitKey,
  isRateLimited,
  recordRateLimitFailure,
} from "@/lib/rate-limit";
import {
  ACCESS_COOKIE,
  LEGACY_SESSION_COOKIE,
  REFRESH_COOKIE,
  accessCookieOptions,
  createAuthSession,
  expiredCookieOptions,
  refreshCookieOptions,
  revokeAllUserSessions,
  revokeSessionById,
  revokeSessionByRefreshToken,
  sessionSecretConfigured,
} from "@/lib/session";
import {
  parseChangePasswordForm,
  parseClaimForm,
  parseLoginForm,
  parseSignupForm,
} from "@/lib/validation";

export type AuthFormState = { error?: string } | null;

export type ChangePasswordFormState =
  | { ok: true }
  | { ok: false; error: string }
  | null;

const LOGIN_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_IP_LIMIT = 15;
const LOGIN_ACCT_LIMIT = 5;

const SIGNUP_WINDOW_MS = 15 * 60 * 1000;
const SIGNUP_IP_LIMIT = 5;

const CLAIM_WINDOW_MS = 15 * 60 * 1000;
const CLAIM_IP_LIMIT = 5;

const CHANGE_PASSWORD_WINDOW_MS = 15 * 60 * 1000;
const CHANGE_PASSWORD_IP_LIMIT = 15;
const CHANGE_PASSWORD_USER_LIMIT = 5;

async function setSessionCookies(accessToken: string, refreshToken: string) {
  const store = await cookies();
  store.set(ACCESS_COOKIE, accessToken, accessCookieOptions());
  store.set(REFRESH_COOKIE, refreshToken, refreshCookieOptions());
  store.set(LEGACY_SESSION_COOKIE, "", expiredCookieOptions());
}

async function clearSessionCookies() {
  const store = await cookies();
  const expired = expiredCookieOptions();
  store.set(ACCESS_COOKIE, "", expired);
  store.set(REFRESH_COOKIE, "", expired);
  store.set(LEGACY_SESSION_COOKIE, "", expired);
}

export async function login(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!sessionSecretConfigured()) {
    return { error: "Authentication is not configured on this server." };
  }

  const headerList = await headers();
  const clientIp = getClientIp(headerList);
  const ipKey = hashRateLimitKey("login:ip", clientIp);

  if (await isRateLimited(ipKey, LOGIN_IP_LIMIT, LOGIN_WINDOW_MS)) {
    return { error: "Too many sign-in attempts. Wait ten minutes." };
  }

  const parsed = parseLoginForm(formData);
  if (!parsed.ok) {
    return { error: parsed.error };
  }

  const acctKey = hashRateLimitKey("login:acct", clientIp, parsed.value.email);
  if (await isRateLimited(acctKey, LOGIN_ACCT_LIMIT, LOGIN_WINDOW_MS)) {
    return { error: "Too many tries for this account. Wait ten minutes." };
  }

  const auth = await authenticateUser(parsed.value);
  if (!auth.ok) {
    await Promise.all([
      recordRateLimitFailure(ipKey, LOGIN_WINDOW_MS),
      recordRateLimitFailure(acctKey, LOGIN_WINDOW_MS),
    ]);
    return { error: "Invalid email or password." };
  }

  await clearRateLimit(acctKey);

  const session = await createAuthSession(
    auth.user.id,
    auth.user.role,
    headerList.get("user-agent"),
  );
  await setSessionCookies(session.accessToken, session.refreshToken);

  redirect("/");
}

export async function signup(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!sessionSecretConfigured()) {
    return { error: "Authentication is not configured on this server." };
  }

  const headerList = await headers();
  const clientIp = getClientIp(headerList);
  const signupIpKey = hashRateLimitKey("signup:ip", clientIp);

  if (await isRateLimited(signupIpKey, SIGNUP_IP_LIMIT, SIGNUP_WINDOW_MS)) {
    return { error: "Too many signup attempts. Wait 15 minutes and try again." };
  }

  await recordRateLimitFailure(signupIpKey, SIGNUP_WINDOW_MS);

  const parsed = parseSignupForm(formData);
  if (!parsed.ok) {
    return { error: parsed.error };
  }

  const created = await registerMember(parsed.value);
  if (!created.ok) {
    return { error: created.error };
  }

  redirect("/login?registered=1");
}

export async function claimOwner(
  _previous: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!sessionSecretConfigured() || !passcodeConfigured()) {
    return { error: "Legacy passcode claim is not configured on this server." };
  }

  const headerList = await headers();
  const clientIp = getClientIp(headerList);
  const claimIpKey = hashRateLimitKey("claim:ip", clientIp);

  if (await isRateLimited(claimIpKey, CLAIM_IP_LIMIT, CLAIM_WINDOW_MS)) {
    return { error: "Too many attempts. Wait 15 minutes and try again." };
  }

  const parsed = parseClaimForm(formData);
  if (!parsed.ok) {
    return { error: parsed.error };
  }

  const claimed = await claimOwnerAccount(parsed.value);
  if (!claimed.ok) {
    await recordRateLimitFailure(claimIpKey, CLAIM_WINDOW_MS);
    return { error: claimed.error };
  }

  await clearRateLimit(claimIpKey);
  updateTag("user:owner");

  const session = await createAuthSession(
    claimed.userId,
    "owner",
    headerList.get("user-agent"),
  );
  await setSessionCookies(session.accessToken, session.refreshToken);

  redirect("/");
}

export async function logout() {
  const store = await cookies();
  const rawRefresh = store.get(REFRESH_COOKIE)?.value;
  if (rawRefresh) {
    await revokeSessionByRefreshToken(rawRefresh);
  } else {
    const session = await getSession();
    if (session) {
      await revokeSessionById(session.sessionId, session.userId);
    }
  }

  await clearSessionCookies();
  redirect("/login");
}

export async function logoutAllDevices() {
  const session = await getSession();
  if (session) {
    await revokeAllUserSessions(session.userId);
  } else {
    const rawRefresh = (await cookies()).get(REFRESH_COOKIE)?.value;
    if (rawRefresh) {
      await revokeSessionByRefreshToken(rawRefresh);
    }
  }

  await clearSessionCookies();
  redirect("/login");
}

export async function changePassword(
  _previous: ChangePasswordFormState,
  formData: FormData,
): Promise<ChangePasswordFormState> {
  const session = await requireUserForAction();

  const headerList = await headers();
  const clientIp = getClientIp(headerList);
  const ipKey = hashRateLimitKey("change-password:ip", clientIp);
  const userKey = hashRateLimitKey("change-password:user", session.userId);

  const [ipLimited, userLimited] = await Promise.all([
    isRateLimited(ipKey, CHANGE_PASSWORD_IP_LIMIT, CHANGE_PASSWORD_WINDOW_MS),
    isRateLimited(userKey, CHANGE_PASSWORD_USER_LIMIT, CHANGE_PASSWORD_WINDOW_MS),
  ]);
  if (ipLimited || userLimited) {
    return {
      ok: false,
      error: "Too many password attempts. Wait 15 minutes and try again.",
    };
  }

  const parsed = parseChangePasswordForm(formData);
  if (!parsed.ok) {
    return { ok: false, error: parsed.error };
  }

  const changed = await changeUserPassword({
    userId: session.userId,
    currentPassword: parsed.value.currentPassword,
    newPassword: parsed.value.newPassword,
  });

  if (!changed.ok) {
    if (changed.code === "INVALID_CURRENT") {
      await Promise.all([
        recordRateLimitFailure(ipKey, CHANGE_PASSWORD_WINDOW_MS),
        recordRateLimitFailure(userKey, CHANGE_PASSWORD_WINDOW_MS),
      ]);
    }
    return { ok: false, error: changed.error };
  }

  await clearRateLimit(userKey);

  // Mint a fresh session for this browser so the user stays signed in while
  // all prior refresh sessions (other devices) remain revoked.
  const freshSession = await createAuthSession(
    session.userId,
    session.role,
    headerList.get("user-agent"),
  );
  await setSessionCookies(freshSession.accessToken, freshSession.refreshToken);

  return { ok: true };
}
