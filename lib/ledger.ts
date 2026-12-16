import { db } from "./db";
import { monthRange } from "./clock";
import type { Direction } from "./generated/prisma/enums";
import { isSafeId } from "./validation";

export type MonthSummary = {
  key: string;
  give: number;
  get: number;
  net: number;
  count: number;
};

export type GroupSummary = {
  id: string;
  name: string;
  give: number;
  get: number;
  net: number;
  count: number;
};

export type CategoryTotal = {
  id: string | null;
  name: string;
  amount: number;
};

export type EntryRow = {
  id: string;
  date: string;
  direction: Direction;
  amountPaise: number;
  note: string | null;
  categoryId: string | null;
  categoryName: string | null;
  groupId: string | null;
};

const EMPTY_TOTALS: Omit<MonthSummary, "key"> = {
  give: 0,
  get: 0,
  net: 0,
  count: 0,
};

/** Every month that has at least one live ungrouped Entry for the user, newest first. */
export async function months(userId: string): Promise<MonthSummary[]> {
  if (!isSafeId(userId)) return [];

  const rows = await db.$queryRaw<
    { key: string; give: bigint; get: bigint; count: bigint }[]
  >`
    SELECT to_char(date, 'YYYY-MM') AS key,
           COALESCE(SUM(amount_paise) FILTER (WHERE direction = 'give'), 0)::bigint AS give,
           COALESCE(SUM(amount_paise) FILTER (WHERE direction = 'get'), 0)::bigint AS get,
           COUNT(*)::bigint AS count
    FROM entries
    WHERE user_id = ${userId} AND deleted_at IS NULL AND group_id IS NULL
    GROUP BY 1
    ORDER BY 1 DESC
  `;

  return rows.map((row) => {
    const give = Number(row.give);
    const get = Number(row.get);
    return {
      key: row.key,
      give,
      get,
      net: get - give,
      count: Number(row.count),
    };
  });
}

/** Every live custom expense group for the user with its totals, newest first. */
export async function groups(userId: string): Promise<GroupSummary[]> {
  if (!isSafeId(userId)) return [];

  const rows = await db.$queryRaw<
    { id: string; name: string; give: bigint; get: bigint; count: bigint }[]
  >`
    SELECT g.id,
           g.name,
           COALESCE(SUM(e.amount_paise) FILTER (WHERE e.direction = 'give'), 0)::bigint AS give,
           COALESCE(SUM(e.amount_paise) FILTER (WHERE e.direction = 'get'), 0)::bigint AS get,
           COUNT(e.id)::bigint AS count
    FROM groups g
    LEFT JOIN entries e
      ON e.group_id = g.id
      AND e.user_id = g.user_id
      AND e.deleted_at IS NULL
    WHERE g.user_id = ${userId} AND g.deleted_at IS NULL
    GROUP BY g.id, g.name, g.created_at
    ORDER BY g.created_at DESC
  `;

  return rows.map((row) => {
    const give = Number(row.give);
    const get = Number(row.get);
    return {
      id: row.id,
      name: row.name,
      give,
      get,
      net: get - give,
      count: Number(row.count),
    };
  });
}

export async function groupById(
  userId: string,
  id: string,
): Promise<{ id: string; name: string } | null> {
  if (!isSafeId(userId) || !isSafeId(id)) return null;

  return db.group.findFirst({
    where: { id, userId, deletedAt: null },
    select: { id: true, name: true },
  });
}

export async function groupsForPicker(
  userId: string,
): Promise<{ id: string; name: string }[]> {
  if (!isSafeId(userId)) return [];

  return db.group.findMany({
    where: { userId, deletedAt: null },
    orderBy: [{ createdAt: "desc" }],
    select: { id: true, name: true },
  });
}

export async function totalsFor(
  userId: string,
  monthKey: string,
): Promise<Omit<MonthSummary, "key">> {
  if (!isSafeId(userId)) return { ...EMPTY_TOTALS };

  const { start, end } = monthRange(monthKey);

  const rows = await db.$queryRaw<
    { give: bigint; get: bigint; count: bigint }[]
  >`
    SELECT COALESCE(SUM(amount_paise) FILTER (WHERE direction = 'give'), 0)::bigint AS give,
           COALESCE(SUM(amount_paise) FILTER (WHERE direction = 'get'), 0)::bigint AS get,
           COUNT(*)::bigint AS count
    FROM entries
    WHERE user_id = ${userId} AND deleted_at IS NULL AND group_id IS NULL AND date >= ${start} AND date < ${end}
  `;

  const row = rows[0] ?? { give: 0n, get: 0n, count: 0n };
  const give = Number(row.give);
  const get = Number(row.get);
  return { give, get, net: get - give, count: Number(row.count) };
}

export async function totalsForGroup(
  userId: string,
  groupId: string,
): Promise<Omit<MonthSummary, "key">> {
  if (!isSafeId(userId) || !isSafeId(groupId)) return { ...EMPTY_TOTALS };

  const rows = await db.$queryRaw<
    { give: bigint; get: bigint; count: bigint }[]
  >`
    SELECT COALESCE(SUM(amount_paise) FILTER (WHERE direction = 'give'), 0)::bigint AS give,
           COALESCE(SUM(amount_paise) FILTER (WHERE direction = 'get'), 0)::bigint AS get,
           COUNT(*)::bigint AS count
    FROM entries
    WHERE user_id = ${userId} AND deleted_at IS NULL AND group_id = ${groupId}
  `;

  const row = rows[0] ?? { give: 0n, get: 0n, count: 0n };
  const give = Number(row.give);
  const get = Number(row.get);
  return { give, get, net: get - give, count: Number(row.count) };
}

/** Spend per category for one month, largest first. `get` rows and group rows are excluded. */
export async function categoryTotals(
  userId: string,
  monthKey: string,
): Promise<CategoryTotal[]> {
  if (!isSafeId(userId)) return [];

  const { start, end } = monthRange(monthKey);

  const grouped = await db.entry.groupBy({
    by: ["categoryId"],
    where: {
      userId,
      deletedAt: null,
      groupId: null,
      direction: "give",
      date: { gte: start, lt: end },
    },
    _sum: { amountPaise: true },
    _count: { _all: true },
  });

  const ids = grouped
    .map((row) => row.categoryId)
    .filter((id): id is string => id !== null);

  const categories = ids.length
    ? await db.category.findMany({
        where: { id: { in: ids } },
        select: { id: true, name: true },
      })
    : [];

  const names = new Map(categories.map((category) => [category.id, category.name]));

  return grouped
    .map((row) => ({
      id: row.categoryId,
      name: row.categoryId
        ? names.get(row.categoryId) ?? "Uncategorised"
        : "Uncategorised",
      amount: row._sum.amountPaise ?? 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

/** Live ungrouped Entries in a month for the user, grouped for reading: newest date first. */
export async function entriesForMonth(
  userId: string,
  monthKey: string,
): Promise<EntryRow[]> {
  if (!isSafeId(userId)) return [];

  const { start, end } = monthRange(monthKey);

  const rows = await db.entry.findMany({
    where: {
      userId,
      deletedAt: null,
      groupId: null,
      date: { gte: start, lt: end },
    },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      date: true,
      direction: true,
      amountPaise: true,
      note: true,
      categoryId: true,
      groupId: true,
      category: { select: { name: true } },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    date: row.date.toISOString().slice(0, 10),
    direction: row.direction,
    amountPaise: row.amountPaise,
    note: row.note,
    categoryId: row.categoryId,
    categoryName: row.category?.name ?? null,
    groupId: row.groupId,
  }));
}

/** Live Entries in a custom group for the user, newest date first. */
export async function entriesForGroup(
  userId: string,
  groupId: string,
): Promise<EntryRow[]> {
  if (!isSafeId(userId) || !isSafeId(groupId)) return [];

  const rows = await db.entry.findMany({
    where: { userId, deletedAt: null, groupId },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    select: {
      id: true,
      date: true,
      direction: true,
      amountPaise: true,
      note: true,
      categoryId: true,
      groupId: true,
      category: { select: { name: true } },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    date: row.date.toISOString().slice(0, 10),
    direction: row.direction,
    amountPaise: row.amountPaise,
    note: row.note,
    categoryId: row.categoryId,
    categoryName: row.category?.name ?? null,
    groupId: row.groupId,
  }));
}

/** Single live Entry by ID scoped to the user, used when opening an entry for editing. */
export async function entryById(
  userId: string,
  id: string,
): Promise<EntryRow | null> {
  if (!isSafeId(userId) || !isSafeId(id)) return null;

  const row = await db.entry.findFirst({
    where: { id, userId, deletedAt: null },
    select: {
      id: true,
      date: true,
      direction: true,
      amountPaise: true,
      note: true,
      categoryId: true,
      groupId: true,
      category: { select: { name: true } },
    },
  });

  if (!row) return null;

  return {
    id: row.id,
    date: row.date.toISOString().slice(0, 10),
    direction: row.direction,
    amountPaise: row.amountPaise,
    note: row.note,
    categoryId: row.categoryId,
    categoryName: row.category?.name ?? null,
    groupId: row.groupId,
  };
}

export async function categoriesForPicker(): Promise<{ id: string; name: string }[]> {
  return db.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true },
  });
}

export function directionTone(direction: Direction): string {
  return direction === "give" ? "text-give" : "text-get";
}
