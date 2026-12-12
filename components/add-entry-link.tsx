"use client";

import Link, { useLinkStatus } from "next/link";
import { buttonVariants } from "@/components/ui/button";

function PendingLabel({ label }: { label: string }) {
  const { pending } = useLinkStatus();
  return (
    <>
      <span>{pending ? "Opening…" : label}</span>
      {pending ? (
        <span
          aria-hidden
          className="inline-block size-3.5 animate-spin rounded-full border-2 border-paper/35 border-t-paper"
        />
      ) : null}
    </>
  );
}

export function AddEntryLink({
  href = "/add",
  className = "",
  size = "sm",
}: {
  href?: string;
  className?: string;
  size?: "default" | "sm" | "lg" | "icon";
}) {
  return (
    <Link
      href={href}
      prefetch={true}
      className={buttonVariants({ variant: "primary", size, className })}
    >
      <PendingLabel label="Add entry" />
    </Link>
  );
}
