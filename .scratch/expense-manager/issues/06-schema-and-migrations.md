# Prisma schema and first migration

Type: task
Status: resolved
Blocked by: 07

## Question

Write the Prisma schema and first migration, encoding the answers from **01 (Entry lifecycle)** and **02 (Month balance semantics)**, both resolved.

Scope: models and relations; money representation (integer paise); date/timezone handling (IST; decide `date` for the Entry date vs `timestamptz` for timestamps); indexes for month queries and category aggregation; Category stored as records so renames don't orphan Entries; soft-delete column for the undo window; `createdAt` / `updatedAt`.

There are **no attachments** — do not add file/blob columns.

AFK: the agent drives it. Resolved when the migration runs against the provisioned Neon database and Prisma Studio shows the tables.

## Answer

Resolved by migration `prisma/migrations/20261208052056_init`, applied to the linked Neon `production` branch (`ep-dawn-mud-bicadped`), and verified by `prisma db seed` + a live query probe.

- **`categories`** — `id` (cuid PK), `name` (unique), `is_preset`, `sort_order`, `created_at`, `updated_at`. Categories are rows, so renaming one never orphans an Entry and custom ones are free.
- **`entries`** — `id` (cuid PK), `date` (`@db.Date`, the IST calendar date), `direction` (`give|get` enum), `amount_paise` (`Int`), `category_id` (nullable FK → `categories`, `ON DELETE SET NULL`), `note` (nullable), `deleted_at` (nullable timestamptz = the undo window), `created_at`, `updated_at`.
- **Money** — integer paise, never floats. Validation caps a line at ₹1 crore.
- **Indexes** — `(date)`, `(deleted_at, date)` for live month reads, `(direction, date)` for the give/get split, `(category_id)` for aggregation.
- **No attachments** — no file/blob columns, per the v1 decision.

Wiring:

- `prisma.config.ts` loads `.env.local` first (Prisma 7 does not), and points migrations at `DATABASE_URL_UNPOOLED`; runtime uses the pooled `DATABASE_URL` through `@prisma/adapter-pg`.
- `lib/db.ts` holds the singleton client; `lib/ledger.ts` has the month/category/entry queries; `lib/entries.ts` has validation + write/soft-delete/restore.
- `prisma/seed.ts` seeds the 8 preset categories and the 25-row demo ledger idempotently (`npm run db:seed`).

Verified against the live database directly (no browser session here, so not Studio): 8 categories, 25 entries, and the columns/indexes below match the migration. `@prisma/client` and `prisma` stay pinned at 7.10.1.
