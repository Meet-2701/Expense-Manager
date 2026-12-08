import Link from "next/link";
import { formatINR, formatSignedINR, monthLabel } from "@/lib/format";
import type { MonthSummary } from "@/lib/ledger";

export function MonthRow({ month }: { month: MonthSummary }) {
  const saved = month.net >= 0;

  return (
    <li>
      <Link
        href={`/month/${month.key}`}
        className="group flex items-baseline justify-between gap-5 py-4 transition-opacity hover:opacity-70"
      >
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-medium">
            {monthLabel(month.key)}
          </span>
          <span className="mt-1 block text-[12.5px] text-muted tabular-nums">
            out {formatINR(month.give)} · in {formatINR(month.get)}
          </span>
        </span>
        <span
          className={`shrink-0 text-[17px] font-semibold tabular-nums ${
            saved ? "text-get" : "text-give"
          }`}
        >
          {formatSignedINR(month.net)}
        </span>
      </Link>
    </li>
  );
}
