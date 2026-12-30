import dotenv from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/lib/generated/prisma/client";

dotenv.config({ path: [".env.local", ".env"], quiet: true });

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const presets = [
  { name: "Food", sortOrder: 1 },
  { name: "Transport", sortOrder: 2 },
  { name: "Bills", sortOrder: 3 },
  { name: "Rent", sortOrder: 4 },
  { name: "Shopping", sortOrder: 5 },
  { name: "Health", sortOrder: 6 },
  { name: "Fun", sortOrder: 7 },
  { name: "Other", sortOrder: 8 },
];

/** Same demo ledger the UI shipped with, now stored as real rows. */
const samples = [
  { id: "seed-e01", date: "2026-12-01", direction: "give", amountPaise: 1_850_000, category: "Rent", note: "December rent" },
  { id: "seed-e02", date: "2026-12-02", direction: "get", amountPaise: 8_500_000, category: "Other", note: "Freelance invoice" },
  { id: "seed-e03", date: "2026-12-03", direction: "give", amountPaise: 46_000, category: "Food", note: "Lunch with team" },
  { id: "seed-e04", date: "2026-12-04", direction: "give", amountPaise: 22_000, category: "Transport", note: "Auto to office" },
  { id: "seed-e05", date: "2026-12-05", direction: "give", amountPaise: 1_29_900, category: "Bills", note: "Electricity" },
  { id: "seed-e06", date: "2026-12-06", direction: "give", amountPaise: 68_000, category: "Food", note: "Groceries" },
  { id: "seed-e07", date: "2026-12-07", direction: "give", amountPaise: 3_49_900, category: "Shopping", note: "Winter jacket" },
  { id: "seed-e08", date: "2026-12-07", direction: "get", amountPaise: 2_400_000, category: "Other", note: "Marching band gig" },
  { id: "seed-e09", date: "2026-12-08", direction: "give", amountPaise: 12_000, category: "Food", note: "Chai and biscuits" },
  { id: "seed-e10", date: "2026-12-08", direction: "give", amountPaise: 85_000, category: "Health", note: "Pharmacy" },
  { id: "seed-e11", date: "2026-11-01", direction: "give", amountPaise: 1_850_000, category: "Rent", note: "November rent" },
  { id: "seed-e12", date: "2026-11-02", direction: "get", amountPaise: 7_200_000, category: "Other", note: "Freelance invoice" },
  { id: "seed-e13", date: "2026-11-05", direction: "give", amountPaise: 1_14_500, category: "Bills", note: "Electricity" },
  { id: "seed-e14", date: "2026-11-09", direction: "give", amountPaise: 5_12_000, category: "Food", note: "Month of groceries" },
  { id: "seed-e15", date: "2026-11-14", direction: "give", amountPaise: 2_24_000, category: "Transport", note: "Fuel" },
  { id: "seed-e16", date: "2026-11-21", direction: "give", amountPaise: 1_89_900, category: "Fun", note: "Concert tickets" },
  { id: "seed-e17", date: "2026-10-01", direction: "give", amountPaise: 1_800_000, category: "Rent", note: "October rent" },
  { id: "seed-e18", date: "2026-10-03", direction: "get", amountPaise: 6_500_000, category: "Other", note: "Freelance invoice" },
  { id: "seed-e19", date: "2026-10-07", direction: "give", amountPaise: 1_08_700, category: "Bills", note: "Electricity" },
  { id: "seed-e20", date: "2026-10-15", direction: "give", amountPaise: 48_000, category: "Food", note: "Dinner" },
  { id: "seed-e21", date: "2026-10-22", direction: "give", amountPaise: 6_49_900, category: "Shopping", note: "Headphones" },
  { id: "seed-e22", date: "2026-09-01", direction: "give", amountPaise: 1_800_000, category: "Rent", note: "September rent" },
  { id: "seed-e23", date: "2026-09-06", direction: "get", amountPaise: 6_500_000, category: "Other", note: "Freelance invoice" },
  { id: "seed-e24", date: "2026-09-12", direction: "give", amountPaise: 3_60_000, category: "Food", note: "Groceries" },
  { id: "seed-e25", date: "2026-09-18", direction: "give", amountPaise: 1_24_000, category: "Bills", note: "Internet + electricity" },
] as const;

async function main() {
  await db.user.upsert({
    where: { id: "owner" },
    create: { id: "owner", name: "Owner", role: "owner" },
    update: {},
  });

  const categoryIds = new Map<string, string>();

  for (const preset of presets) {
    const row = await db.category.upsert({
      where: { name: preset.name },
      create: { name: preset.name, isPreset: true, sortOrder: preset.sortOrder },
      update: { isPreset: true, sortOrder: preset.sortOrder },
    });
    categoryIds.set(row.name, row.id);
  }

  for (const sample of samples) {
    const categoryId = categoryIds.get(sample.category);
    if (!categoryId) throw new Error(`Missing category ${sample.category}`);

    const data = {
      userId: "owner",
      date: new Date(`${sample.date}T00:00:00.000Z`),
      direction: sample.direction,
      amountPaise: sample.amountPaise,
      categoryId,
      note: sample.note,
      deletedAt: null,
    };

    await db.entry.upsert({
      where: { id: sample.id },
      create: { id: sample.id, ...data },
      update: data,
    });
  }

  const [categories, entries] = await Promise.all([
    db.category.count(),
    db.entry.count(),
  ]);

  console.log(`Seeded ${categories} categories and ${entries} entries.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
