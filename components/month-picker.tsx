"use client";

import { useRouter } from "next/navigation";
import { monthLabel } from "@/lib/format";

export function MonthPicker({
  months,
  value,
}: {
  months: string[];
  value: string;
}) {
  const router = useRouter();

  return (
    <label className="relative inline-flex shrink-0 items-center">
      <span className="sr-only">Month</span>
      <select
        value={value}
        onChange={(event) => router.push(`/analysis?month=${event.target.value}`)}
        className="appearance-none rounded-full border border-rule bg-surface py-1.5 pl-3.5 pr-8 text-[12.5px] font-medium outline-none"
      >
        {months.map((month) => (
          <option key={month} value={month}>
            {monthLabel(month)}
          </option>
        ))}
      </select>
      <svg
        aria-hidden
        className="pointer-events-none absolute right-2.5 text-muted"
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </label>
  );
}
