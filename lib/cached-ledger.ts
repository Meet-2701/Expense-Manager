import { unstable_cache } from "next/cache";
import {
  categoriesForPicker,
  categoryTotals,
  entriesForMonth,
  months,
  totalsFor,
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

export const cachedCategories = unstable_cache(
  categoriesForPicker,
  ["ledger-categories"],
  {
    tags: ["ledger", "categories"],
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
