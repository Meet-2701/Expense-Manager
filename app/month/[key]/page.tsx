import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { EntryList } from "@/components/entry-list";
import { buttonVariants } from "@/components/ui/button";
import { cachedEntriesForMonth, cachedTotalsFor } from "@/lib/cached-ledger";
import { formatINR, formatSignedINR, monthLabel } from "@/lib/format";
import { isValidMonthKey } from "@/lib/clock";
import { requireOwner } from "@/lib/auth-guard";

export default async function MonthPage({
  params,
}: {
  params: Promise<{ key: string }>;
}) {
  await requireOwner();

  const { key } = await params;
  if (!isValidMonthKey(key)) notFound();

  const [totals, entries] = await Promise.all([
    cachedTotalsFor(key),
    cachedEntriesForMonth(key),
  ]);

  return (
    <>
      <SiteHeader />

      <div className="mt-8 flex items-center justify-between gap-4">
        <div>
          <p className="text-[13px] text-muted">Month</p>
          <h1 className="mt-1 text-[26px] font-semibold tracking-[-0.02em]">
            {monthLabel(key)}
          </h1>
        </div>
        <Link
          href="/add"
          prefetch={true}
          className={buttonVariants({ variant: "primary", size: "sm" })}
        >
          Add entry
        </Link>
      </div>

      <dl className="glass-card mt-6 grid grid-cols-3 divide-x divide-rule/70 rounded-2xl px-4">
        <div className="py-4 pr-4">
          <dt className="text-[12px] text-muted">Out</dt>
          <dd className="mt-1 text-[15px] font-semibold tabular-nums text-give">
            {formatINR(totals.give)}
          </dd>
        </div>
        <div className="px-4 py-4">
          <dt className="text-[12px] text-muted">In</dt>
          <dd className="mt-1 text-[15px] font-semibold tabular-nums text-get">
            {formatINR(totals.get)}
          </dd>
        </div>
        <div className="py-4 pl-4 text-right">
          <dt className="text-[12px] text-muted">Net</dt>
          <dd
            className={`mt-1 text-[15px] font-semibold tabular-nums ${totals.net >= 0 ? "text-get" : "text-give"
              }`}
          >
            {formatSignedINR(totals.net)}
          </dd>
        </div>
      </dl>

      {entries.length > 0 ? (
        <EntryList entries={entries} />
      ) : (
        <div className="glass-card mt-8 rounded-2xl px-5 py-10 text-center">
          <p className="text-[14px] font-medium">This month is empty</p>
          <p className="mt-1 text-[13px] text-muted">
            Add an entry and it lands here.
          </p>
        </div>
      )}
    </>
  );
}

// The ledger is live data: never prerender or cache it.
export const dynamic = "force-dynamic";
