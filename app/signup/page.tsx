import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/auth-forms";
import { APP_ICON, APP_NAME } from "@/lib/app-env";
import { getMemberCapacity } from "@/lib/auth";
import { sessionSecretConfigured } from "@/lib/session";

export const metadata: Metadata = {
  title: `Create account — ${APP_NAME}`,
};

export default async function SignupPage() {
  if (!sessionSecretConfigured()) {
    redirect("/login");
  }

  const capacity = await getMemberCapacity();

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
          Create an account
        </h1>
        <p className="mt-1 text-[13px] text-muted">
          Private ledger, limited to {capacity.max} members.
        </p>

        {capacity.full ? (
          <div className="mt-5">
            <p
              role="status"
              className="rounded-xl bg-give-wash px-3.5 py-3 text-[13px] leading-relaxed text-give"
            >
              Signups are full — all {capacity.max} member spots are taken.
              Existing members can still sign in.
            </p>
            <p className="mt-4 text-center text-[13px] text-muted">
              <Link
                href="/login"
                className="font-medium text-accent underline-offset-4 hover:underline"
              >
                Back to sign in
              </Link>
            </p>
          </div>
        ) : (
          <>
            <SignupForm />
            <p className="mt-4 text-center text-[13px] text-muted">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-medium text-accent underline-offset-4 hover:underline"
              >
                Sign in
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export const dynamic = "force-dynamic";
