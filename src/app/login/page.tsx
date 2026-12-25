import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { LoginForm } from "@/components/auth-forms";
import { APP_ICON, APP_NAME } from "@/lib/app-env";
import { isOwnerUnclaimed } from "@/lib/auth";
import { sessionSecretConfigured } from "@/lib/session";

export const metadata: Metadata = {
  title: `Sign in — ${APP_NAME}`,
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string; reason?: string }>;
}) {
  const { registered, reason } = await searchParams;
  const configured = sessionSecretConfigured();
  const unclaimedOwner = configured ? await isOwnerUnclaimed() : false;

  return (
    <div className="mx-auto flex min-h-[75dvh] w-full max-w-[380px] flex-col justify-center px-2">
      <div className="glass-card rounded-[24px] p-6">
        <div className="flex items-center gap-2.5">
          <Image
            src={APP_ICON}
            alt=""
            width={28}
            height={28}
            priority
            className="size-7 rounded-lg object-cover"
          />
          <p className="text-[13px] font-medium text-muted">{APP_NAME}</p>
        </div>

        <h1 className="mt-3 text-[24px] font-semibold tracking-[-0.02em]">
          {configured ? "Sign in" : "Auth not configured"}
        </h1>
        <p className="mt-1 text-[13px] text-muted">
          {configured
            ? "Access your personal expense ledger."
            : "Set AUTH_SECRET in your environment to enable sign in."}
        </p>

        {registered === "1" ? (
          <p
            role="status"
            className="mt-4 rounded-xl bg-get-wash px-3.5 py-2.5 text-[13px] text-get"
          >
            Account created. Sign in with your email and password.
          </p>
        ) : null}

        {reason === "expired" ? (
          <p
            role="status"
            className="mt-4 rounded-xl bg-give-wash px-3.5 py-2.5 text-[13px] text-give"
          >
            Signed out after 7 days of inactivity. Sign in again.
          </p>
        ) : null}

        {reason === "revoked" ? (
          <p
            role="status"
            className="mt-4 rounded-xl bg-give-wash px-3.5 py-2.5 text-[13px] text-give"
          >
            You&apos;ve been signed out. Sign in again.
          </p>
        ) : null}

        {configured ? (
          <>
            <LoginForm />

            <p className="mt-4 text-center text-[13px] text-muted">
              New here?{" "}
              <Link
                href="/signup"
                className="font-medium text-accent underline-offset-4 hover:underline"
              >
                Create an account
              </Link>
            </p>

            {unclaimedOwner ? (
              <div className="mt-4 border-t border-rule/70 pt-4 text-center text-[13px] text-muted">
                Existing owner?{" "}
                <Link
                  href="/claim"
                  className="font-medium text-accent underline-offset-4 hover:underline"
                >
                  Claim your ledger
                </Link>
              </div>
            ) : null}
          </>
        ) : (
          <div className="mt-5 text-[13px] leading-relaxed text-muted">
            <p>
              This server has no <code className="text-ink">AUTH_SECRET</code>{" "}
              (32+ characters).
            </p>
            <pre className="glass-input mt-3 overflow-x-auto rounded-xl p-3 text-[12px] text-ink">
              openssl rand -base64 32
            </pre>
            <p className="mt-2">
              Paste it into <code className="text-ink">.env.local</code> as{" "}
              <code className="text-ink">AUTH_SECRET</code> and restart the server.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export const dynamic = "force-dynamic";
