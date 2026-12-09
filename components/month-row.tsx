"use client";

import Link, { useLinkStatus } from "next/link";
import { formatINR, formatSignedINR, monthLabel } from "@/lib/format";
import type { MonthSummary } from "@/lib/ledger";

function RowChevron() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span
      aria-hidden
      className="inline-block size-3.5 animate-spin rounded-full border-2 border-muted/35 border-t-ink"
    />
  ) : (
    <svg
      aria-hidden
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-muted/60 transition-transform group-hover:translate-x-0.5"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

export function MonthRow({ month }: { month: MonthSummary }) {
  const saved = month.net >= 0;

  return (
    <li>
      <Link
        href={`/month/${month.key}`}
        prefetch={true}
        className="group -mx-2 flex items-center justify-between gap-4 rounded-xl px-2 py-3.5 transition-all duration-100 hover:bg-rule/25 active:scale-[0.99] active:bg-rule/40"
      >
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-medium">
            {monthLabel(month.key)}
          </span>
          <span className="mt-1 block text-[12.5px] text-muted tabular-nums">
            out {formatINR(month.give)} · in {formatINR(month.get)}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          <span
            className={`text-[16.5px] font-semibold tabular-nums ${
              saved ? "text-get" : "text-give"
            }`}
          >
            {formatSignedINR(month.net)}
          </span>
          <RowChevron />
        </span>
      </Link>
    </li>
  );
}
