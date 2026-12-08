/**
 * End-to-end probe against the real Neon database.
 *
 *   npx tsx scripts/e2e.mts
 *
 * Exercises the same functions the Server Actions and pages call: validation,
 * insert, month aggregation, category aggregation, soft delete and restore.
 * Leaves the database as it found it.
 */
import dotenv from "dotenv";

dotenv.config({ path: [".env.local", ".env"], quiet: true });

const { db } = await import("../lib/db.ts");
const { parseEntryForm, insertEntry, softDeleteEntryById, restoreEntryById } =
  await import("../lib/entries.ts");
const { entriesForMonth, months, totalsFor, categoryTotals } = await import(
  "../lib/ledger.ts"
);
const { hashPasscode, verifyPasscodeHash } = await import("../lib/passcode.ts");
const { todayIST, currentMonthKey } = await import("../lib/clock.ts");

let failed = 0;

function check(label: string, passed: boolean, detail = "") {
  console.log(`${passed ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
  if (!passed) failed += 1;
}

function form(overrides: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(overrides)) data.set(key, value);
  return data;
}

const today = todayIST();
const monthKey = currentMonthKey();

console.log(`IST today: ${today} · month ${monthKey}\n`);

// 1. Validation
check(
  "rejects empty amount",
  parseEntryForm(form({ direction: "give", amount: "", date: today, categoryId: "x" })).ok === false,
);
check(
  "rejects zero amount",
  parseEntryForm(form({ direction: "give", amount: "0", date: today, categoryId: "x" })).ok === false,
);
check(
  "rejects give without category",
  parseEntryForm(form({ direction: "give", amount: "10", date: today })).ok === false,
);
check(
  "rejects impossible date",
  parseEntryForm(form({ direction: "get", amount: "10", date: "2026-02-31", categoryId: "" })).ok === false,
);
check(
  "accepts ₹1,234.56 as 123456 paise",
  (() => {
    const parsed = parseEntryForm(
      form({ direction: "get", amount: "1,234.56", date: today, categoryId: "" }),
    );
    return parsed.ok && parsed.value.amountPaise === 123456;
  })(),
);

// 2. Read path
const beforeMonths = await months();
const beforeTotals = await totalsFor(monthKey);
check("months() returns rows", beforeMonths.length > 0, `${beforeMonths.length} months`);
check(
  "months are newest-first",
  beforeMonths.every((m, i) => i === 0 || beforeMonths[i - 1].key > m.key),
  beforeMonths.map((m) => m.key).join(" "),
);
check(
  "current month is listed",
  beforeMonths.some((m) => m.key === monthKey),
  monthKey,
);

// 3. Write path
const category = await db.category.findFirst({ where: { name: "Food" }, select: { id: true } });
if (!category) throw new Error("Food category is missing — run `npm run db:seed`");

const probe = await insertEntry({
  direction: "give",
  amountPaise: 12_345,
  date: today,
  note: "e2e probe — safe to delete",
  categoryId: category.id,
});
check("insertEntry() writes a row", probe.ok === true);
if (!probe.ok) {
  await db.$disconnect();
  process.exit(1);
}

const [afterTotal, afterCategories, afterEntries] = await Promise.all([
  totalsFor(monthKey),
  categoryTotals(monthKey),
  entriesForMonth(monthKey),
]);
check(
  "month total grows by the new amount",
  afterTotal.give === beforeTotals.give + 12_345,
  `${beforeTotals.give} -> ${afterTotal.give}`,
);
check(
  "category total includes it",
  afterCategories.some((row) => row.name === "Food" && row.amount >= 12_345),
);
check("entry list contains it", afterEntries.some((row) => row.id === probe.id));

// 4. Soft delete + undo
await softDeleteEntryById(probe.id);
check("soft delete removes it from totals", (await totalsFor(monthKey)).give === beforeTotals.give);

await restoreEntryById(probe.id);
check(
  "undo restores it",
  (await totalsFor(monthKey)).give === beforeTotals.give + 12_345,
);

// 5. Auth primitives
const stored = await hashPasscode("correct horse battery");
check("hash verifies the right passcode", await verifyPasscodeHash("correct horse battery", stored));
check("hash rejects the wrong passcode", (await verifyPasscodeHash("wrong", stored)) === false);
check("hash is salted (scrypt format)", stored.startsWith("scrypt:16384:8:1:"));

// 6. Clean up the probe row for real
await db.entry.delete({ where: { id: probe.id } });
const leftovers = await db.entry.count({ where: { note: "e2e probe — safe to delete" } });
check("probe row removed", leftovers === 0);

await db.$disconnect();
console.log(`\n${failed ? `${failed} CHECK(S) FAILED` : "ALL CHECKS PASSED"}`);
if (failed) process.exit(1);
