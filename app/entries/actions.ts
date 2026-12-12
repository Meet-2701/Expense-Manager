"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/auth-guard";
import {
  insertEntry,
  insertGroup,
  parseEntryForm,
  restoreEntryById,
  softDeleteEntryById,
  softDeleteGroupById,
  updateEntryById,
} from "@/lib/entries";

export type EntryFormState =
  | { ok: true; id: string; monthKey: string }
  | { ok?: false; error: string }
  | null;

export type GroupFormState = { error: string } | null;

function revalidateLedger({
  monthKeys = [],
  groupIds = [],
}: {
  monthKeys?: (string | null | undefined)[];
  groupIds?: (string | null | undefined)[];
}) {
  updateTag("ledger");
  revalidatePath("/");
  revalidatePath("/analysis");
  for (const monthKey of new Set(monthKeys.filter(Boolean) as string[])) {
    revalidatePath(`/month/${monthKey}`);
  }
  for (const groupId of new Set(groupIds.filter(Boolean) as string[])) {
    revalidatePath(`/group/${groupId}`);
  }
}

export async function createEntry(
  _previous: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  await requireOwner();

  const parsed = parseEntryForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const created = await insertEntry(parsed.value);
  if (!created.ok) return { error: created.error };

  revalidateLedger({
    monthKeys: [created.monthKey],
    groupIds: [created.groupId],
  });
  redirect(
    created.groupId ? `/group/${created.groupId}` : `/month/${created.monthKey}`,
  );
}

export async function updateEntry(
  entryId: string,
  _previous: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  await requireOwner();

  const parsed = parseEntryForm(formData);
  if (!parsed.ok) return { error: parsed.error };

  const updated = await updateEntryById(entryId, parsed.value);
  if (!updated.ok) return { error: updated.error };

  revalidateLedger({
    monthKeys: [updated.prevMonthKey, updated.monthKey],
    groupIds: [updated.prevGroupId, updated.groupId],
  });
  redirect(
    updated.groupId ? `/group/${updated.groupId}` : `/month/${updated.monthKey}`,
  );
}

/** Soft delete: the undo window is a UI grace period, the row stays recoverable. */
export async function softDeleteEntry(id: string): Promise<{ ok: boolean }> {
  await requireOwner();
  const target = await softDeleteEntryById(id);
  revalidateLedger({
    monthKeys: [target.monthKey],
    groupIds: [target.groupId],
  });
  return { ok: true };
}

export async function restoreEntry(id: string): Promise<{ ok: boolean }> {
  await requireOwner();
  const target = await restoreEntryById(id);
  revalidateLedger({
    monthKeys: [target.monthKey],
    groupIds: [target.groupId],
  });
  return { ok: true };
}

export async function createGroup(
  _previous: GroupFormState,
  formData: FormData,
): Promise<GroupFormState> {
  await requireOwner();

  const rawName = String(formData.get("name") ?? "");
  const created = await insertGroup(rawName);
  if (!created.ok) return { error: created.error };

  revalidateLedger({ groupIds: [created.id] });
  redirect(`/group/${created.id}`);
}

export async function deleteGroup(id: string): Promise<void> {
  await requireOwner();
  await softDeleteGroupById(id);
  revalidateLedger({ groupIds: [id] });
  redirect("/");
}
