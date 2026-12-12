import { db } from "./db";
import { monthRange } from "./clock";
import type { Direction } from "./generated/prisma/enums";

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

/** Every month that has at least one live ungrouped Entry, newest first. */
export async function months(): Promise<MonthSummary[]> {
  const rows = await db.$queryRaw<
    { key: string; give: bigint; get: bigint; count: bigint }[]
  >`
    SELECT to_char(date, 'YYYY-MM') AS key,
           COALESCE(SUM(amount_paise) FILTER (WHERE direction = 'give'), 0)::bigint AS give,
           COALESCE(SUM(amount_paise) FILTER (WHERE direction = 'get'), 0)::bigint AS get,
           COUNT(*)::bigint AS count
    FROM entries
    WHERE deleted_at IS NULL AND group_id IS NULL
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

/** Every live custom expense group with its totals, newest first. */
export async function groups(): Promise<GroupSummary[]> {
  const rows = await db.$queryRaw<
    { id: string; name: string; give: bigint; get: bigint; count: bigint }[]
  >`
    SELECT g.id,
           g.name,
           COALESCE(SUM(e.amount_paise) FILTER (WHERE e.direction = 'give'), 0)::bigint AS give,
           COALESCE(SUM(e.amount_paise) FILTER (WHERE e.direction = 'get'), 0)::bigint AS get,
           COUNT(e.id)::bigint AS count
    FROM groups g
    LEFT JOIN entries e ON e.group_id = g.id AND e.deleted_at IS NULL
    WHERE g.deleted_at IS NULL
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
  id: string,
): Promise<{ id: string; name: string } | null> {
  return db.group.findFirst({
    where: { id, deletedAt: null },
    select: { id: true, name: true },
  });
}

export async function groupsForPicker(): Promise<{ id: string; name: string }[]> {
  return db.group.findMany({
    where: { deletedAt: null },
    orderBy: [{ createdAt: "desc" }],
    select: { id: true, name: true },
  });
}

export async function totalsFor(monthKey: string): Promise<Omit<MonthSummary, "key">> {
  const { start, end } = monthRange(monthKey);

  const rows = await db.$queryRaw<
    { give: bigint; get: bigint; count: bigint }[]
  >`
    SELECT COALESCE(SUM(amount_paise) FILTER (WHERE direction = 'give'), 0)::bigint AS give,
           COALESCE(SUM(amount_paise) FILTER (WHERE direction = 'get'), 0)::bigint AS get,
           COUNT(*)::bigint AS count
    FROM entries
    WHERE deleted_at IS NULL AND group_id IS NULL AND date >= ${start} AND date < ${end}
  `;

  const row = rows[0] ?? { give: 0n, get: 0n, count: 0n };
  const give = Number(row.give);
  const get = Number(row.get);
  return { give, get, net: get - give, count: Number(row.count) };
}

export async function totalsForGroup(
  groupId: string,
): Promise<Omit<MonthSummary, "key">> {
  const rows = await db.$queryRaw<
    { give: bigint; get: bigint; count: bigint }[]
  >`
    SELECT COALESCE(SUM(amount_paise) FILTER (WHERE direction = 'give'), 0)::bigint AS give,
           COALESCE(SUM(amount_paise) FILTER (WHERE direction = 'get'), 0)::bigint AS get,
           COUNT(*)::bigint AS count
    FROM entries
    WHERE deleted_at IS NULL AND group_id = ${groupId}
  `;

  const row = rows[0] ?? { give: 0n, get: 0n, count: 0n };
  const give = Number(row.give);
  const get = Number(row.get);
  return { give, get, net: get - give, count: Number(row.count) };
}

/** Spend per category for one month, largest first. `get` rows and group rows are excluded. */
export async function categoryTotals(monthKey: string): Promise<CategoryTotal[]> {
  const { start, end } = monthRange(monthKey);

  const grouped = await db.entry.groupBy({
    by: ["categoryId"],
    where: {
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

/** Live ungrouped Entries in a month, grouped for reading: newest date first. */
export async function entriesForMonth(monthKey: string): Promise<EntryRow[]> {
  const { start, end } = monthRange(monthKey);

  const rows = await db.entry.findMany({
    where: { deletedAt: null, groupId: null, date: { gte: start, lt: end } },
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

/** Live Entries in a custom group, newest date first. */
export async function entriesForGroup(groupId: string): Promise<EntryRow[]> {
  const rows = await db.entry.findMany({
    where: { deletedAt: null, groupId },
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

/** Single live Entry by ID, used when opening an entry for editing. */
export async function entryById(id: string): Promise<EntryRow | null> {
  const row = await db.entry.findFirst({
    where: { id, deletedAt: null },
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
