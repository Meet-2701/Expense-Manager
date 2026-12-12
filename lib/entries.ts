import { db } from "./db";
import { isValidDateKey } from "./clock";
import type { Direction } from "./generated/prisma/enums";

export const MAX_AMOUNT_PAISE = 1_000_000_000; // ₹1 crore
export const MAX_NOTE_LENGTH = 500;
export const MAX_GROUP_NAME_LENGTH = 80;

export type EntryInput = {
  direction: Direction;
  amountPaise: number;
  date: string;
  note: string | null;
  categoryId: string | null;
  groupId: string | null;
};

export type ParseResult =
  | { ok: true; value: EntryInput }
  | { ok: false; error: string };

function parseAmountToPaise(raw: string): number | null {
  const cleaned = raw.replace(/[\s,₹]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const rupees = Number(cleaned);
  if (!Number.isFinite(rupees)) return null;
  const paise = Math.round(rupees * 100);
  if (paise <= 0 || paise > MAX_AMOUNT_PAISE) return null;
  return paise;
}

/** Pure validation: no database, no request context, easy to test. */
export function parseEntryForm(formData: FormData): ParseResult {
  const direction = String(formData.get("direction") ?? "");
  if (direction !== "give" && direction !== "get") {
    return { ok: false, error: "Choose whether the money went out or came in." };
  }

  const amountPaise = parseAmountToPaise(String(formData.get("amount") ?? ""));
  if (amountPaise === null) {
    return { ok: false, error: "Enter an amount above zero, up to ₹1 crore." };
  }

  const date = String(formData.get("date") ?? "");
  if (!isValidDateKey(date)) {
    return { ok: false, error: "Pick a valid date." };
  }

  const note = String(formData.get("note") ?? "").trim();
  if (note.length > MAX_NOTE_LENGTH) {
    return { ok: false, error: `Note must be ${MAX_NOTE_LENGTH} characters or fewer.` };
  }

  const rawCategoryId = String(formData.get("categoryId") ?? "");
  const categoryId = rawCategoryId === "" ? null : rawCategoryId;

  if (direction === "give" && !categoryId) {
    return { ok: false, error: "Give entries need a category." };
  }

  const rawGroupId = String(formData.get("groupId") ?? "").trim();
  const groupId = rawGroupId === "" ? null : rawGroupId;

  return {
    ok: true,
    value: {
      direction,
      amountPaise,
      date,
      note: note || null,
      categoryId,
      groupId,
    },
  };
}

export async function insertEntry(
  input: EntryInput,
): Promise<
  | { ok: true; id: string; monthKey: string; groupId: string | null }
  | { ok: false; error: string }
> {
  if (input.categoryId) {
    const exists = await db.category.findUnique({
      where: { id: input.categoryId },
      select: { id: true },
    });
    if (!exists) return { ok: false, error: "That category no longer exists." };
  }

  if (input.groupId) {
    const groupExists = await db.group.findFirst({
      where: { id: input.groupId, deletedAt: null },
      select: { id: true },
    });
    if (!groupExists) return { ok: false, error: "That group no longer exists." };
  }

  const entry = await db.entry.create({
    data: {
      date: new Date(`${input.date}T00:00:00.000Z`),
      direction: input.direction,
      amountPaise: input.amountPaise,
      categoryId: input.categoryId,
      groupId: input.groupId,
      note: input.note,
    },
    select: { id: true, date: true, groupId: true },
  });

  return {
    ok: true,
    id: entry.id,
    monthKey: entry.date.toISOString().slice(0, 7),
    groupId: entry.groupId,
  };
}

export async function updateEntryById(
  id: string,
  input: EntryInput,
): Promise<
  | {
      ok: true;
      id: string;
      monthKey: string;
      prevMonthKey: string;
      groupId: string | null;
      prevGroupId: string | null;
    }
  | { ok: false; error: string }
> {
  const existing = await db.entry.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, date: true, groupId: true },
  });
  if (!existing) {
    return { ok: false, error: "That entry no longer exists." };
  }

  if (input.categoryId) {
    const exists = await db.category.findUnique({
      where: { id: input.categoryId },
      select: { id: true },
    });
    if (!exists) return { ok: false, error: "That category no longer exists." };
  }

  if (input.groupId) {
    const groupExists = await db.group.findFirst({
      where: { id: input.groupId, deletedAt: null },
      select: { id: true },
    });
    if (!groupExists) return { ok: false, error: "That group no longer exists." };
  }

  const updated = await db.entry.update({
    where: { id },
    data: {
      date: new Date(`${input.date}T00:00:00.000Z`),
      direction: input.direction,
      amountPaise: input.amountPaise,
      categoryId: input.categoryId,
      groupId: input.groupId,
      note: input.note,
    },
    select: { id: true, date: true, groupId: true },
  });

  return {
    ok: true,
    id: updated.id,
    monthKey: updated.date.toISOString().slice(0, 7),
    prevMonthKey: existing.date.toISOString().slice(0, 7),
    groupId: updated.groupId,
    prevGroupId: existing.groupId,
  };
}

export async function softDeleteEntryById(
  id: string,
): Promise<{ monthKey: string; groupId: string | null }> {
  const entry = await db.entry.update({
    where: { id },
    data: { deletedAt: new Date() },
    select: { date: true, groupId: true },
  });
  return {
    monthKey: entry.date.toISOString().slice(0, 7),
    groupId: entry.groupId,
  };
}

export async function restoreEntryById(
  id: string,
): Promise<{ monthKey: string; groupId: string | null }> {
  const entry = await db.entry.update({
    where: { id },
    data: { deletedAt: null },
    select: { date: true, groupId: true },
  });
  return {
    monthKey: entry.date.toISOString().slice(0, 7),
    groupId: entry.groupId,
  };
}

export async function insertGroup(
  rawName: string,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const name = rawName.trim();
  if (!name) {
    return { ok: false, error: "Enter a group name." };
  }
  if (name.length > MAX_GROUP_NAME_LENGTH) {
    return {
      ok: false,
      error: `Name must be ${MAX_GROUP_NAME_LENGTH} characters or fewer.`,
    };
  }

  const group = await db.group.create({
    data: { name },
    select: { id: true },
  });

  return { ok: true, id: group.id };
}

export async function softDeleteGroupById(id: string): Promise<void> {
  const now = new Date();
  await db.$transaction([
    db.entry.updateMany({
      where: { groupId: id, deletedAt: null },
      data: { deletedAt: now },
    }),
    db.group.update({
      where: { id },
      data: { deletedAt: now },
    }),
  ]);
}
