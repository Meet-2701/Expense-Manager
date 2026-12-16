import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { MonthRow } from "@/components/month-row";
import { GroupRow } from "@/components/group-row";
import { AddEntryLink } from "@/components/add-entry-link";
import { NewGroupButton } from "@/components/new-group-button";
import { cachedGroups, cachedMonths } from "@/lib/cached-ledger";
import { getUserProfile, requireUser } from "@/lib/auth-guard";

export default async function MonthsPage() {
  const session = await requireUser();

  const [user, all, groups] = await Promise.all([
    getUserProfile(session.userId),
    cachedMonths(session.userId),
    cachedGroups(session.userId),
  ]);
  if (!user) redirect("/login");

  if (all.length === 0 && groups.length === 0) {
    return (
      <>
        <SiteHeader user={user} />
        <section className="mt-16 text-center">
          <p className="text-[15px] font-medium">No entries yet</p>
          <p className="mx-auto mt-1.5 max-w-[30ch] text-[13px] leading-relaxed text-muted">
            Add your first line — money out or money in — or start a separate
            group for a trip.
          </p>
          <div className="mt-6 flex items-center justify-center gap-2.5">
            <AddEntryLink size="default" />
            <NewGroupButton size="default" variant="secondary" />
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <SiteHeader user={user} />

      {groups.length > 0 ? (
        <section className="mt-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[13px] font-medium text-muted">Groups</h2>
            <NewGroupButton />
          </div>
          <ul className="glass-card mt-3 divide-y divide-rule/70 rounded-2xl px-4">
            {groups.map((group) => (
              <GroupRow key={group.id} group={group} />
            ))}
          </ul>
        </section>
      ) : null}

      {all.length > 0 ? (
        <section className="mt-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[13px] font-medium text-muted">All months</h2>
            {groups.length === 0 ? <NewGroupButton /> : null}
          </div>
          <ul className="glass-card mt-3 divide-y divide-rule/70 rounded-2xl px-4">
            {all.map((month) => (
              <MonthRow key={month.key} month={month} />
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}

// The ledger is live data: never prerender or cache it.
export const dynamic = "force-dynamic";
