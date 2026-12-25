import { notFound, redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { EntryForm } from "@/components/entry-form";
import { cachedCategories, cachedGroupsForPicker } from "@/lib/cached-ledger";
import { entryById } from "@/lib/ledger";
import { todayIST } from "@/lib/clock";
import { getUserProfile, requireUser } from "@/lib/auth-guard";

export default async function AddPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; group?: string }>;
}) {
  const session = await requireUser();
  const { edit, group } = await searchParams;

  const [user, categories, groups, initialEntry, today] = await Promise.all([
    getUserProfile(session.userId),
    cachedCategories(),
    cachedGroupsForPicker(session.userId),
    edit ? entryById(session.userId, edit) : Promise.resolve(null),
    Promise.resolve(todayIST()),
  ]);
  if (!user) redirect("/login");

  if (edit && !initialEntry) notFound();

  const defaultGroupId = initialEntry
    ? initialEntry.groupId
    : group && groups.some((g) => g.id === group)
      ? group
      : null;

  return (
    <>
      <SiteHeader user={user} />

      <div className="mt-4">
        <h1 className="text-[22px] font-semibold tracking-[-0.02em]">
          {initialEntry ? "Edit entry" : "New entry"}
        </h1>
        <p className="mt-0.5 text-[12.5px] text-muted">
          {initialEntry
            ? "Update the details and save."
            : "Money out or money in — one line at a time."}
        </p>
      </div>

      <div className="glass-card mt-3 rounded-[20px] p-4">
        <EntryForm
          categories={categories}
          groups={groups}
          today={today}
          initialEntry={initialEntry}
          defaultGroupId={defaultGroupId}
        />
      </div>
    </>
  );
}

// The ledger is live data: never prerender or cache it.
export const dynamic = "force-dynamic";
