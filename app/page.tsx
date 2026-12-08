import { SiteHeader } from "@/components/site-header";
import { MonthRow } from "@/components/month-row";
import { months } from "@/lib/ledger";
import { formatINR, monthLabel } from "@/lib/format";
import { requireOwner } from "@/lib/auth-guard";

export default async function MonthsPage() {
  await requireOwner();

  const all = await months();

  if (all.length === 0) {
    return (
      <>
        <SiteHeader />
        <section className="mt-16 text-center">
          <p className="text-[15px] font-medium">No entries yet</p>
          <p className="mx-auto mt-1.5 max-w-[30ch] text-[13px] leading-relaxed text-muted">
            Add your first line — money out or money in — and this page becomes
            your ledger.
          </p>
          <a
            href="/add"
            className="mt-6 inline-flex h-11 items-center rounded-[8px] bg-ink px-5 text-[13px] font-medium text-paper"
          >
            Add an entry
          </a>
        </section>
      </>
    );
  }

  return (
    <>
      <SiteHeader />

      <section className="mt-8">
        <h2 className="text-[13px] font-medium text-muted">All months</h2>
        <ul className="mt-2 divide-y divide-rule border-t border-rule">
          {all.map((month) => (
            <MonthRow key={month.key} month={month} />
          ))}
        </ul>
      </section>
    </>
  );
}

// The ledger is live data: never prerender or cache it.
export const dynamic = "force-dynamic";
