"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { authConfigured, verifyPasscodeHash } from "@/lib/passcode";
import {
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  createSessionToken,
} from "@/lib/session";
import { registerFailure, clearFailures, tooManyFailures } from "@/lib/rate-limit";

export async function login(formData: FormData) {
  if (!authConfigured()) redirect("/login?error=unconfigured");

  const passcode = String(formData.get("passcode") ?? "");
  const headerList = await headers();
  const clientKey = headerList.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

  if (tooManyFailures(clientKey)) redirect("/login?error=throttled");

  if (!passcode || !(await verifyPasscodeHash(passcode, process.env.PASSCODE_HASH))) {
    registerFailure(clientKey);
    redirect("/login?error=wrong");
  }

  clearFailures(clientKey);

  const store = await cookies();
  store.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  redirect("/");
}

export async function logout() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}
