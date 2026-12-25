import { notFound, redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { EntryList } from "@/components/entry-list";
import { AddEntryLink } from "@/components/add-entry-link";
import { DeleteGroupButton } from "@/components/delete-group-button";
import {
  cachedEntriesForGroup,
  cachedGroupById,
  cachedTotalsForGroup,
} from "@/lib/cached-ledger";
import { formatINR, formatSignedINR } from "@/lib/format";
import { getUserProfile, requireUser } from "@/lib/auth-guard";

export default async function GroupPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireUser();
  const { id } = await params;

  const [user, group] = await Promise.all([
    getUserProfile(session.userId),
    cachedGroupById(session.userId, id),
  ]);
  if (!user) redirect("/login");
  if (!group) notFound();

  const [totals, entries] = await Promise.all([
    cachedTotalsForGroup(session.userId, group.id),
    cachedEntriesForGroup(session.userId, group.id),
  ]);

  return (
    <>
      <SiteHeader user={user} />

      <div className="mt-8 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[13px] text-muted">Group</p>
          <h1 className="mt-1 truncate text-[26px] font-semibold tracking-[-0.02em]">
            {group.name}
          </h1>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <DeleteGroupButton
            groupId={group.id}
            groupName={group.name}
            entryCount={entries.length}
          />
          <AddEntryLink href={`/add?group=${group.id}`} />
        </div>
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
            className={`mt-1 text-[15px] font-semibold tabular-nums ${totals.net >= 0 ? "text-get" : "text-give"}`}
          >
            {formatSignedINR(totals.net)}
          </dd>
        </div>
      </dl>

      {entries.length > 0 ? (
        <EntryList entries={entries} emptyTitle="This group is empty" />
      ) : (
        <div className="glass-card mt-8 rounded-2xl px-5 py-10 text-center">
          <p className="text-[14px] font-medium">This group is empty</p>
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
