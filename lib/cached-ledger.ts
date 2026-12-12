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

/**
 * Server-cached ledger reads. Every mutation in `app/entries/actions.ts`
 * calls `updateTag("ledger")`, expiring these immediately (read-your-own-writes)
 * while making repeat navigations and prefetches avoid cold cross-region DB queries.
 */
export const cachedMonths = unstable_cache(months, ["ledger-months"], {
  tags: ["ledger"],
  revalidate: 120,
});

export const cachedGroups = unstable_cache(groups, ["ledger-groups"], {
  tags: ["ledger"],
  revalidate: 120,
});

export const cachedGroupsForPicker = unstable_cache(
  groupsForPicker,
  ["ledger-groups-picker"],
  {
    tags: ["ledger"],
    revalidate: 120,
  },
);

export const cachedGroupById = unstable_cache(
  async (id: string) => groupById(id),
  ["ledger-group-by-id"],
  {
    tags: ["ledger"],
    revalidate: 120,
  },
);

export const cachedCategories = unstable_cache(
  categoriesForPicker,
  ["ledger-categories"],
  {
    tags: ["ledger"],
    revalidate: 3600,
  },
);

export const cachedTotalsFor = unstable_cache(
  async (monthKey: string) => totalsFor(monthKey),
  ["ledger-totals-for"],
  {
    tags: ["ledger"],
    revalidate: 120,
  },
);

export const cachedTotalsForGroup = unstable_cache(
  async (groupId: string) => totalsForGroup(groupId),
  ["ledger-totals-for-group"],
  {
    tags: ["ledger"],
    revalidate: 120,
  },
);

export const cachedCategoryTotals = unstable_cache(
  async (monthKey: string) => categoryTotals(monthKey),
  ["ledger-category-totals"],
  {
    tags: ["ledger"],
    revalidate: 120,
  },
);

export const cachedEntriesForMonth = unstable_cache(
  async (monthKey: string) => entriesForMonth(monthKey),
  ["ledger-entries-for-month"],
  {
    tags: ["ledger"],
    revalidate: 120,
  },
);

export const cachedEntriesForGroup = unstable_cache(
  async (groupId: string) => entriesForGroup(groupId),
  ["ledger-entries-for-group"],
  {
    tags: ["ledger"],
    revalidate: 120,
  },
);
