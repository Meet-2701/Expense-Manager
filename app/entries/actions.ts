"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/auth-guard";
import {
  insertEntry,
  parseEntryForm,
  restoreEntryById,
  softDeleteEntryById,
} from "@/lib/entries";

export type EntryFormState =
  | { ok: true; id: string; monthKey: string }
  | { ok?: false; error: string }
  | null;

function revalidateLedger(monthKey: string) {
  revalidatePath("/");
  revalidatePath("/analysis");
  revalidatePath(`/month/${monthKey}`);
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

  // Redirect to the month page so the user sees their entry immediately
  revalidatePath(`/month/${created.monthKey}`);
  revalidatePath("/");
  revalidatePath("/analysis");
  redirect(`/month/${created.monthKey}`);
}

/** Soft delete: the undo window is a UI grace period, the row stays recoverable. */
export async function softDeleteEntry(id: string): Promise<{ ok: boolean }> {
  await requireOwner();
  revalidateLedger(await softDeleteEntryById(id));
  return { ok: true };
}

export async function restoreEntry(id: string): Promise<{ ok: boolean }> {
  await requireOwner();
  revalidateLedger(await restoreEntryById(id));
  return { ok: true };
}
