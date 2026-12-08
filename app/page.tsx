import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { MonthRow } from "@/components/month-row";
import { months } from "@/lib/ledger";
import { formatINR, monthLabel } from "@/lib/format";
import { requireOwner } from "@/lib/auth-guard";

export default async function MonthsPage() {
  await requireOwner();

  const all = await months();
  const current = all[0];
  const earlier = all.slice(1);

  if (!current) {
    return (
      <>
        <SiteHeader />
        <section className="mt-16 text-center">
          <p className="text-[15px] font-medium">No entries yet</p>
          <p className="mx-auto mt-1.5 max-w-[30ch] text-[13px] leading-relaxed text-muted">
            Add your first line — money out or money in — and this page becomes
            your ledger.
          </p>
          <Link
            href="/add"
            className="mt-6 inline-flex h-11 items-center rounded-[8px] bg-ink px-5 text-[13px] font-medium text-paper"
          >
            Add an entry
          </Link>
        </section>
      </>
    );
  }

  return (
    <>
      <SiteHeader />

      <section className="mt-10">
        <p className="text-[13px] text-muted">{monthLabel(current.key)}</p>
        <p
          className={`mt-1.5 text-[54px] font-semibold leading-[0.95] tracking-[-0.035em] tabular-nums ${
            current.net < 0 ? "text-give" : ""
          }`}
        >
          {formatINR(Math.abs(current.net))}
        </p>
        <p className="mt-2 text-[13px] text-muted">
          {current.net >= 0 ? "saved this month" : "more out than in this month"}
        </p>

        <dl className="mt-7 flex items-center gap-8 border-t border-rule pt-5">
          <div className="flex items-center gap-2">
            <span aria-hidden className="size-1.5 rounded-full bg-give" />
            <dt className="text-[13px] text-muted">Out</dt>
            <dd className="text-[13px] font-medium tabular-nums">
              {formatINR(current.give)}
            </dd>
          </div>
          <div className="flex items-center gap-2">
            <span aria-hidden className="size-1.5 rounded-full bg-get" />
            <dt className="text-[13px] text-muted">In</dt>
            <dd className="text-[13px] font-medium tabular-nums">
              {formatINR(current.get)}
            </dd>
          </div>
        </dl>
      </section>

      <section className="mt-12">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-[13px] font-medium text-muted">Earlier months</h2>
          <Link
            href="/add"
            className="text-[13px] font-medium text-accent underline-offset-4 hover:underline"
          >
            Add entry
          </Link>
        </div>
        <ul className="mt-2 divide-y divide-rule border-t border-rule">
          {earlier.map((month) => (
            <MonthRow key={month.key} month={month} />
          ))}
        </ul>
        {earlier.length === 0 ? (
          <p className="border-b border-rule py-4 text-[13px] text-muted">
            Nothing earlier yet.
          </p>
        ) : null}
      </section>
    </>
  );
}

// The ledger is live data: never prerender or cache it.
export const dynamic = "force-dynamic";
