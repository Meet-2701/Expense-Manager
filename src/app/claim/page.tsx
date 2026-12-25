import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ClaimOwnerForm } from "@/components/auth-forms";
import { APP_ICON, APP_NAME } from "@/lib/app-env";
import { isOwnerUnclaimed } from "@/lib/auth";
import { sessionSecretConfigured } from "@/lib/session";

export const metadata: Metadata = {
  title: `Claim owner ledger — ${APP_NAME}`,
};

export default async function ClaimPage() {
  if (!sessionSecretConfigured() || !(await isOwnerUnclaimed())) {
    redirect("/login");
  }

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
          Claim owner ledger
        </h1>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">
          One-time setup using your existing passcode to move your existing
          entries to an email and password login.
        </p>

        <ClaimOwnerForm />

        <p className="mt-4 text-center text-[13px] text-muted">
          <Link
            href="/login"
            className="font-medium text-accent underline-offset-4 hover:underline"
          >
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export const dynamic = "force-dynamic";
