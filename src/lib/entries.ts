import { db } from "./db";
import { isValidDateKey } from "./clock";
import type { Direction } from "./generated/prisma/enums";
import { isSafeId } from "./validation";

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

  const rawCategoryId = String(formData.get("categoryId") ?? "").trim();
  const categoryId = rawCategoryId === "" ? null : rawCategoryId;
  if (categoryId !== null && !isSafeId(categoryId)) {
    return { ok: false, error: "Invalid category." };
  }

  if (direction === "give" && !categoryId) {
    return { ok: false, error: "Give entries need a category." };
  }

  const rawGroupId = String(formData.get("groupId") ?? "").trim();
  const groupId = rawGroupId === "" ? null : rawGroupId;
  if (groupId !== null && !isSafeId(groupId)) {
    return { ok: false, error: "Invalid group." };
  }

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
  userId: string,
  input: EntryInput,
): Promise<
  | { ok: true; id: string; monthKey: string; groupId: string | null }
  | { ok: false; error: string }
> {
  if (!isSafeId(userId)) {
    return { ok: false, error: "Unauthorized." };
  }

  if (input.categoryId && !isSafeId(input.categoryId)) {
    return { ok: false, error: "That category no longer exists." };
  }
  if (input.groupId && !isSafeId(input.groupId)) {
    return { ok: false, error: "That group no longer exists." };
  }

  // Independent existence checks: run concurrently instead of two
  // sequential Neon round-trips on every save.
  const [category, group] = await Promise.all([
    input.categoryId
      ? db.category.findUnique({
          where: { id: input.categoryId },
          select: { id: true },
        })
      : Promise.resolve(null),
    input.groupId
      ? db.group.findFirst({
          where: { id: input.groupId, userId, deletedAt: null },
          select: { id: true },
        })
      : Promise.resolve(null),
  ]);
  if (input.categoryId && !category) {
    return { ok: false, error: "That category no longer exists." };
  }
  if (input.groupId && !group) {
    return { ok: false, error: "That group no longer exists." };
  }

  const entry = await db.entry.create({
    data: {
      userId,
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
  userId: string,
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
  if (!isSafeId(userId) || !isSafeId(id)) {
    return { ok: false, error: "That entry no longer exists." };
  }

  const existing = await db.entry.findFirst({
    where: { id, userId, deletedAt: null },
    select: { id: true, date: true, groupId: true },
  });
  if (!existing) {
    return { ok: false, error: "That entry no longer exists." };
  }

  if (input.categoryId && !isSafeId(input.categoryId)) {
    return { ok: false, error: "That category no longer exists." };
  }
  if (input.groupId && !isSafeId(input.groupId)) {
    return { ok: false, error: "That group no longer exists." };
  }

  const [category, group] = await Promise.all([
    input.categoryId
      ? db.category.findUnique({
          where: { id: input.categoryId },
          select: { id: true },
        })
      : Promise.resolve(null),
    input.groupId
      ? db.group.findFirst({
          where: { id: input.groupId, userId, deletedAt: null },
          select: { id: true },
        })
      : Promise.resolve(null),
  ]);
  if (input.categoryId && !category) {
    return { ok: false, error: "That category no longer exists." };
  }
  if (input.groupId && !group) {
    return { ok: false, error: "That group no longer exists." };
  }

  const updated = await db.entry.updateMany({
    where: { id, userId, deletedAt: null },
    data: {
      date: new Date(`${input.date}T00:00:00.000Z`),
      direction: input.direction,
      amountPaise: input.amountPaise,
      categoryId: input.categoryId,
      groupId: input.groupId,
      note: input.note,
    },
  });

  if (updated.count !== 1) {
    return { ok: false, error: "That entry no longer exists." };
  }

  return {
    ok: true,
    id,
    monthKey: input.date.slice(0, 7),
    prevMonthKey: existing.date.toISOString().slice(0, 7),
    groupId: input.groupId,
    prevGroupId: existing.groupId,
  };
}

export async function softDeleteEntryById(
  userId: string,
  id: string,
): Promise<{ monthKey: string; groupId: string | null } | null> {
  if (!isSafeId(userId) || !isSafeId(id)) return null;

  const existing = await db.entry.findFirst({
    where: { id, userId, deletedAt: null },
    select: { date: true, groupId: true },
  });
  if (!existing) return null;

  const res = await db.entry.updateMany({
    where: { id, userId, deletedAt: null },
    data: { deletedAt: new Date() },
  });
  if (res.count !== 1) return null;

  return {
    monthKey: existing.date.toISOString().slice(0, 7),
    groupId: existing.groupId,
  };
}

export async function restoreEntryById(
  userId: string,
  id: string,
): Promise<{ monthKey: string; groupId: string | null } | null> {
  if (!isSafeId(userId) || !isSafeId(id)) return null;

  const existing = await db.entry.findFirst({
    where: { id, userId, deletedAt: { not: null } },
    select: { date: true, groupId: true },
  });
  if (!existing) return null;

  const res = await db.entry.updateMany({
    where: { id, userId, deletedAt: { not: null } },
    data: { deletedAt: null },
  });
  if (res.count !== 1) return null;

  return {
    monthKey: existing.date.toISOString().slice(0, 7),
    groupId: existing.groupId,
  };
}

export async function insertGroup(
  userId: string,
  rawName: string,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  if (!isSafeId(userId)) {
    return { ok: false, error: "Unauthorized." };
  }

  const name = rawName.trim();
  if (!name) {
    return { ok: false, error: "Enter a group name." };
  }
  if (/[\x00-\x1f\x7f]/.test(name)) {
    return { ok: false, error: "Group name contains unsupported characters." };
  }
  if (name.length > MAX_GROUP_NAME_LENGTH) {
    return {
      ok: false,
      error: `Name must be ${MAX_GROUP_NAME_LENGTH} characters or fewer.`,
    };
  }

  const group = await db.group.create({
    data: { userId, name },
    select: { id: true },
  });

  return { ok: true, id: group.id };
}

export async function softDeleteGroupById(
  userId: string,
  id: string,
): Promise<boolean> {
  if (!isSafeId(userId) || !isSafeId(id)) return false;

  return db.$transaction(async (tx) => {
    const existing = await tx.group.findFirst({
      where: { id, userId, deletedAt: null },
      select: { id: true },
    });
    if (!existing) return false;

    const now = new Date();
    await tx.entry.updateMany({
      where: { groupId: id, userId, deletedAt: null },
      data: { deletedAt: now },
    });
    const res = await tx.group.updateMany({
      where: { id, userId, deletedAt: null },
      data: { deletedAt: now },
    });
    return res.count === 1;
  });
}
