import { db } from "./db";
import { isValidDateKey } from "./clock";
import type { Direction } from "./generated/prisma/enums";

export const MAX_AMOUNT_PAISE = 1_000_000_000; // ₹1 crore
export const MAX_NOTE_LENGTH = 500;

export type EntryInput = {
  direction: Direction;
  amountPaise: number;
  date: string;
  note: string | null;
  categoryId: string | null;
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

  return {
    ok: true,
    value: {
      direction,
      amountPaise,
      date,
      note: note || null,
      categoryId,
    },
  };
}

export async function insertEntry(
  input: EntryInput,
): Promise<{ ok: true; id: string; monthKey: string } | { ok: false; error: string }> {
  if (input.categoryId) {
    const exists = await db.category.findUnique({
      where: { id: input.categoryId },
      select: { id: true },
    });
    if (!exists) return { ok: false, error: "That category no longer exists." };
  }

  const entry = await db.entry.create({
    data: {
      date: new Date(`${input.date}T00:00:00.000Z`),
      direction: input.direction,
      amountPaise: input.amountPaise,
      categoryId: input.categoryId,
      note: input.note,
    },
    select: { id: true, date: true },
  });

  return {
    ok: true,
    id: entry.id,
    monthKey: entry.date.toISOString().slice(0, 7),
  };
}

export async function softDeleteEntryById(id: string): Promise<string> {
  const entry = await db.entry.update({
    where: { id },
    data: { deletedAt: new Date() },
    select: { date: true },
  });
  return entry.date.toISOString().slice(0, 7);
}

export async function restoreEntryById(id: string): Promise<string> {
  const entry = await db.entry.update({
    where: { id },
    data: { deletedAt: null },
    select: { date: true },
  });
  return entry.date.toISOString().slice(0, 7);
}
