import Link from "next/link";
import { unstable_cache } from "next/cache";
import { SiteHeader } from "@/components/site-header";
import { MonthRow } from "@/components/month-row";
import { buttonVariants } from "@/components/ui/button";
import { months } from "@/lib/ledger";
import { requireOwner } from "@/lib/auth-guard";

const getCachedMonths = unstable_cache(months, ["ledger-months"], {
  tags: ["ledger"],
  revalidate: 60,
});

export default async function MonthsPage() {
  await requireOwner();

  const all = await getCachedMonths();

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
          <Link
            href="/add"
            className={buttonVariants({ variant: "primary", className: "mt-6" })}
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

      <section className="mt-8">
        <h2 className="text-[13px] font-medium text-muted">All months</h2>
        <ul className="glass-card mt-3 divide-y divide-rule/70 rounded-2xl px-4">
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
