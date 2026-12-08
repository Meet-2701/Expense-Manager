import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authConfigured } from "./passcode";
import { SESSION_COOKIE, verifySessionToken } from "./session";

/**
 * Call at the top of every page and Server Action that touches the ledger.
 * No user table: one passcode, one owner.
 */
export async function requireOwner(): Promise<void> {
  if (!authConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Auth is not configured");
    }
    return;
  }

  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!(await verifySessionToken(token))) redirect("/login");
}
