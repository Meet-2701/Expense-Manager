import { unstable_cache } from "next/cache";
import {
  categoriesForPicker,
  categoryTotals,
  entriesForGroup,
  entriesForMonth,
  groupById,
  groups,
  groupsForPicker,
  months,
  totalsFor,
  totalsForGroup,
} from "./ledger";
import { isSafeId } from "./validation";

function ledgerTag(userId: string): string {
  return `ledger:${userId}`;
}

/**
 * Per-user server-cached ledger reads. Every user-scoped call partitions both
 * `keyParts` and `tags` by `userId` (`ledger:${userId}`), preventing cross-user
 * cache poisoning while letting mutations invalidate only the acting user's cache.
 */
export function cachedMonths(userId: string) {
  if (!isSafeId(userId)) return Promise.resolve([]);
  return unstable_cache(
    async () => months(userId),
    ["ledger-months", userId],
    { tags: [ledgerTag(userId)], revalidate: 120 },
  )();
}

export function cachedGroups(userId: string) {
  if (!isSafeId(userId)) return Promise.resolve([]);
  return unstable_cache(
    async () => groups(userId),
    ["ledger-groups", userId],
    { tags: [ledgerTag(userId)], revalidate: 120 },
  )();
}

export function cachedGroupsForPicker(userId: string) {
  if (!isSafeId(userId)) return Promise.resolve([]);
  return unstable_cache(
    async () => groupsForPicker(userId),
    ["ledger-groups-picker", userId],
    { tags: [ledgerTag(userId)], revalidate: 120 },
  )();
}

export function cachedGroupById(userId: string, id: string) {
  if (!isSafeId(userId) || !isSafeId(id)) return Promise.resolve(null);
  return unstable_cache(
    async () => groupById(userId, id),
    ["ledger-group-by-id", userId, id],
    { tags: [ledgerTag(userId)], revalidate: 120 },
  )();
}

export const cachedCategories = unstable_cache(
  categoriesForPicker,
  ["ledger-categories"],
  {
    tags: ["categories"],
    revalidate: 3600,
  },
);

export function cachedTotalsFor(userId: string, monthKey: string) {
  if (!isSafeId(userId)) {
    return Promise.resolve({ give: 0, get: 0, net: 0, count: 0 });
  }
  return unstable_cache(
    async () => totalsFor(userId, monthKey),
    ["ledger-totals-for", userId, monthKey],
    { tags: [ledgerTag(userId)], revalidate: 120 },
  )();
}

export function cachedTotalsForGroup(userId: string, groupId: string) {
  if (!isSafeId(userId) || !isSafeId(groupId)) {
    return Promise.resolve({ give: 0, get: 0, net: 0, count: 0 });
  }
  return unstable_cache(
    async () => totalsForGroup(userId, groupId),
    ["ledger-totals-for-group", userId, groupId],
    { tags: [ledgerTag(userId)], revalidate: 120 },
  )();
}

export function cachedCategoryTotals(userId: string, monthKey: string) {
  if (!isSafeId(userId)) return Promise.resolve([]);
  return unstable_cache(
    async () => categoryTotals(userId, monthKey),
    ["ledger-category-totals", userId, monthKey],
    { tags: [ledgerTag(userId)], revalidate: 120 },
  )();
}

export function cachedEntriesForMonth(userId: string, monthKey: string) {
  if (!isSafeId(userId)) return Promise.resolve([]);
  return unstable_cache(
    async () => entriesForMonth(userId, monthKey),
    ["ledger-entries-for-month", userId, monthKey],
    { tags: [ledgerTag(userId)], revalidate: 120 },
  )();
}

export function cachedEntriesForGroup(userId: string, groupId: string) {
  if (!isSafeId(userId) || !isSafeId(groupId)) return Promise.resolve([]);
  return unstable_cache(
    async () => entriesForGroup(userId, groupId),
    ["ledger-entries-for-group", userId, groupId],
    { tags: [ledgerTag(userId)], revalidate: 120 },
  )();
}
