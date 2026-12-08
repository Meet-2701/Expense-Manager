import type { Metadata } from "next";
import { authConfigured } from "@/lib/passcode";
import { login } from "./actions";

export const metadata: Metadata = {
  title: "Unlock — Khata",
};

const messages: Record<string, string> = {
  wrong: "That passcode is not right.",
  throttled: "Too many tries. Wait ten minutes.",
  unconfigured: "The passcode is not configured on this server.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const configured = authConfigured();
  const message = error ? messages[error] : undefined;

  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-[380px] flex-col justify-center px-4">
      <p className="text-[13px] text-muted">Khata</p>
      <h1 className="mt-1.5 text-[26px] font-semibold tracking-[-0.02em]">
        {configured ? "Enter your passcode" : "Passcode not set up"}
      </h1>

      {configured ? (
        <form action={login} className="mt-6 rounded-[14px] border border-rule bg-surface p-5">
          <label className="block">
            <span className="sr-only">Passcode</span>
            <input
              name="passcode"
              type="password"
              inputMode="text"
              autoComplete="current-password"
              autoFocus
              required
              className="h-12 w-full rounded-[8px] border border-rule bg-surface px-3.5 text-[16px] outline-none focus:border-accent"
            />
          </label>

          {message ? (
            <p role="alert" className="mt-3 text-[13px] text-give">
              {message}
            </p>
          ) : null}

          <button
            type="submit"
            className="mt-4 h-12 w-full rounded-[8px] bg-ink text-[14px] font-medium text-paper transition-colors hover:bg-ink/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
          >
            Unlock
          </button>
        </form>
      ) : (
        <div className="mt-6 rounded-[14px] border border-rule bg-surface p-5 text-[13px] leading-relaxed text-muted">
          <p>
            This server has no <code className="text-ink">PASSCODE_HASH</code> or{" "}
            <code className="text-ink">AUTH_SECRET</code>, so the app is open in
            development.
          </p>
          <p className="mt-3">To lock it:</p>
          <pre className="mt-2 overflow-x-auto rounded-[8px] bg-paper p-3 text-[12px] text-ink">
            npm run passcode:hash
          </pre>
          <p className="mt-2">
            Paste the printed hash into <code className="text-ink">.env.local</code>{" "}
            and restart the server.
          </p>
        </div>
      )}
    </main>
  );
}
