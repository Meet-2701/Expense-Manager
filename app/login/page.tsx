import type { Metadata } from "next";
import Image from "next/image";
import { Button } from "@/components/ui/button";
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
    <div className="mx-auto flex min-h-[75dvh] w-full max-w-[380px] flex-col justify-center px-2">
      <div className="glass-card rounded-[24px] p-6">
        <div className="flex items-center gap-2.5">
          <Image
            src="/icon.png"
            alt=""
            width={28}
            height={28}
            priority
            className="size-7 rounded-lg object-cover"
          />
          <p className="text-[13px] font-medium text-muted">Khata</p>
        </div>

        <h1 className="mt-3 text-[24px] font-semibold tracking-[-0.02em]">
          {configured ? "Enter your passcode" : "Passcode not set up"}
        </h1>
        <p className="mt-1 text-[13px] text-muted">
          {configured
            ? "Unlock your personal expense ledger."
            : "Configure your local environment to enable the lock."}
        </p>

        {configured ? (
          <form action={login} className="mt-5">
            <label className="block">
              <span className="sr-only">Passcode</span>
              <input
                name="passcode"
                type="password"
                inputMode="text"
                autoComplete="current-password"
                autoFocus
                required
                placeholder="Passcode"
                className="glass-input h-12 w-full rounded-xl px-3.5 text-[16px] outline-none placeholder:text-muted/60 focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </label>

            {message ? (
              <p role="alert" className="mt-3 text-[13px] text-give">
                {message}
              </p>
            ) : null}

            <Button type="submit" variant="primary" size="lg" className="mt-4 w-full">
              Unlock
            </Button>
          </form>
        ) : (
          <div className="mt-5 text-[13px] leading-relaxed text-muted">
            <p>
              This server has no <code className="text-ink">PASSCODE_HASH</code> or{" "}
              <code className="text-ink">AUTH_SECRET</code>, so the app is open in
              development.
            </p>
            <p className="mt-3">To lock it:</p>
            <pre className="glass-input mt-2 overflow-x-auto rounded-xl p-3 text-[12px] text-ink">
              npm run passcode:hash
            </pre>
            <p className="mt-2">
              Paste the printed hash into <code className="text-ink">.env.local</code>{" "}
              and restart the server.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
