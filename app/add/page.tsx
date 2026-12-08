import { SiteHeader } from "@/components/site-header";
import { EntryForm } from "@/components/entry-form";
import { categoriesForPicker } from "@/lib/ledger";
import { todayIST } from "@/lib/clock";
import { requireOwner } from "@/lib/auth-guard";

export default async function AddPage() {
  await requireOwner();

  const [categories, today] = await Promise.all([
    categoriesForPicker(),
    Promise.resolve(todayIST()),
  ]);

  return (
    <>
      <SiteHeader />

      <div className="mt-6">
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">New entry</h1>
        <p className="mt-0.5 text-[12.5px] text-muted">
          Money out or money in — one line at a time.
        </p>
      </div>

      <div className="mt-4 rounded-[14px] border border-rule bg-surface p-4">
        <EntryForm categories={categories} today={today} />
      </div>
    </>
  );
}

// The ledger is live data: never prerender or cache it.
export const dynamic = "force-dynamic";
