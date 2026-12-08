# Stack facts — expense app

Captured 2026-12-08 by a delegated research run against official docs. Treat as the reference for versions and platform limits.

> **Superseded in part:** receipt attachments were dropped from v1 on 2026-12-08, so §3 (uploads) and the Vercel Blob / R2 / Supabase Storage comparison no longer apply. They are kept only for the day attachments return.

## 1. Next.js

- **Stable: 16.5.1** (`next@latest`, published 2026-12-07). 16.5.0 shipped 2026-12-02; 16.0 GA 2025-10-21. Requires **Node ≥20.9**, TS ≥5.1; Turbopack is the default bundler.
  - https://nextjs.org/blog/next-16 (2025-10-21)
  - https://nextjs.org/blog/next-16-5 (2026-12-02)
- **`middleware.ts` → `proxy.ts`**: renamed file + `proxy` export, Node runtime only (edge unsupported; old middleware still works but deprecated). Config flags renamed (`skipMiddlewareUrlNormalize` → `skipProxyUrlNormalize`).
  - https://nextjs.org/docs/app/guides/upgrading/version-16
- **Async request APIs are mandatory** — sync `params`, `searchParams`, `cookies()`, `headers()`, `draftMode()` access was removed, not just deprecated.
- **Caching**: `cacheComponents` (PPR + `"use cache"`) is **opt-in**, not default; default is request-time rendering. `revalidateTag(tag)` now needs a `cacheLife` profile (`revalidateTag('x','max')`); new `updateTag()`/`refresh()` are Server-Action-only; `cacheLife`/`cacheTag` are stable. Server Actions remain stable.
- Other gotchas: `next lint` removed, `next/image` defaults tightened (`qualities: [75]`, `minimumCacheTTL` 4h, query-string `localPatterns`), parallel-route slots need `default.js`. A scheduled security release lands **2026-12-15 on the 16.5 line** — stay on latest 16.5.x.
  - https://nextjs.org/blog/upcoming-nextjs-security-release-december-2026

## 2. Mutations

- **Server Actions for your own UI's mutations; Route Handlers for public HTTP, webhooks, streaming, uploads.** Actions are POST-only, dispatched **sequentially** by the client, and reachable by direct POST — authorize inside every action. A form action returns updated UI + data in one roundtrip.
  - https://nextjs.org/docs/app/getting-started/mutating-data (2026-10-14)
  - https://nextjs.org/docs/app/guides/backend-for-frontend (2026-12-04)
- **Optimistic UI**: `useOptimistic` + `startTransition`/`useTransition`; the optimistic value reverts when the server render arrives and an action error goes to the nearest error boundary (no manual catch). State set **after `await` is not part of the transition** — wrap post-await `setState` in `startTransition`. For read-your-writes use `updateTag()`, or `refresh()` for uncached reads; `revalidatePath()` in a Route Handler does not refresh the client UI.
  - https://nextjs.org/docs/app/guides/interactive-apps (2026-10-12)

## 3. Uploads

- **Vercel Functions: 4.5 MB request body default.** 20 MiB exists only as **Public Beta (2026-11-20)** and requires fluid compute + **Performance 4 GB memory (Pro/Enterprise)** + `VERCEL_SUPPORT_LARGE_REQUEST_BODY=1`; Edge stays 4.5 MB. So a 5–10 MB receipt cannot go through a Hobby function. Server Actions are worse: **1 MB default** (`serverActions.bodySizeLimit`).
  - https://vercel.com/docs/functions/limitations (2026-08-24)
  - https://vercel.com/changelog/vercel-functions-now-support-request-bodies-up-to-20mib
- **Recommended: client direct-to-storage.** Server issues a short-lived presigned/token URL after auth; browser PUTs the file; store only the key/URL.
- **Vercel Blob**: `@vercel/blob` `handleUpload` route + browser `upload()`; Hobby free = **1 GB storage, 10 GB transfer, 10k simple / 2k advanced ops**, then $0.05/GB transfer; private-store reads route through a Function (extra cost). Simplest on Vercel.
  - https://vercel.com/docs/vercel-blob/usage-and-pricing (2026-09-23)
  - https://vercel.com/docs/vercel-blob/client-upload (2026-09-15)
- **Cloudflare R2**: free **10 GB storage, free egress**, $0.015/GB-mo after; S3 API + presigned PUT, no first-party Next SDK, needs bucket/CORS/token setup. Best egress economics, most setup.
  - https://developers.cloudflare.com/r2/pricing/ (2026-10-30)
- **Supabase Storage**: free **1 GB, 5 GB egress, 50 MB/file cap**; easy only if already on Supabase.
  - https://supabase.com/pricing

## 4. Postgres

- **Vercel Postgres no longer exists** — existing stores were migrated to Neon in Dec 2024; new projects use Marketplace integrations.
  - https://vercel.com/docs/postgres (2026-01-13)
- **Neon free**: 100 CU-hours/mo, 1 GB storage, 5 GB egress, 100 projects, **never pauses**; compute scales to zero after 5 min and resumes in a few hundred ms. Pooled `-pooler` hostname = PgBouncer transaction mode, 10k clients; use the direct connection for migrations.
  - https://neon.com/pricing (2026-12-07)
  - https://neon.com/docs/connect/connection-pooling (2026-11-26)
- **Supabase free**: 500 MB DB, **project pauses after 1 week of inactivity** and must be manually restored — the surprise that rules it out for a sporadically used personal app. Pooler: Supavisor transaction mode on port 6543.
  - https://supabase.com/pricing
  - https://supabase.com/docs/guides/database/connecting-to-postgres
- **Verdict: Neon** — no pause, Vercel Marketplace auto-injects env vars, pooled string works serverless by default.

## 5. ORM

- **Prisma ORM 7.10.1** is stable; Prisma 7 is Rust-free/ESM and **requires a driver adapter** (`@prisma/adapter-pg`) plus an explicit generated-client `output`, and no longer auto-loads `.env`.
  - https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7
- **Trap: npm `prisma@latest` currently resolves to `8.0.0-rc.40`** (Prisma 8 is still an RC; `@prisma/client@latest` is 7.10.1). Pin both to `7.10.1`.
- **Prisma Studio ships with the 7 CLI; the 8 CLI has no `studio` command.**
  - https://www.prisma.io/docs/orm/tools/prisma-studio
- Drizzle Studio is `drizzle-kit studio` (drizzle-orm 0.45.4 / drizzle-kit 0.31.11).
  - https://orm.drizzle.team/docs/drizzle-kit-studio
- **Recommendation: Prisma 7.10.1 + Studio** for inspection-first solo work. Drizzle is leaner/SQL-first with smaller bundles — pick it only if cold start/bundle size matters more than browsing.

## 6. Single-user auth

- **Simplest safe: one passcode + signed httpOnly cookie.** Store an env secret, compare a hash in constant time, issue a `jose` HS256 JWT (`httpOnly`, `secure`, `sameSite:'lax'`, `exp`), verify in a cached DAL and in every action — not only in `proxy`. ~50 lines, no vendor.
  - https://nextjs.org/docs/app/guides/authentication (2026-12-03)
- **Avoid Auth.js/NextAuth now**: npm latest is 4.24.15; v5 is still `5.0.0-beta.32`, and the project has been folded into Better Auth — the migration path is **uncertain**.
  - https://github.com/nextauthjs/next-auth/discussions/13252
- **Clerk** free 50k MRU is safe and polished but is a third-party dependency + dashboard for one user; **Supabase Auth** only makes sense if Supabase already hosts DB/storage.

## Recommended stack

- `next@16.5.1`, `react@19.3.1`, Node 22 LTS, TypeScript 5.x — App Router, Turbopack, `proxy.ts` if needed
- Mutations: Server Actions + `useOptimistic` / `useActionState`; `zod` for validation
- DB: Neon free Postgres, pooled `-pooler` connection string, `@neondatabase/serverless` 1.2.2 (or `pg`)
- ORM: `prisma@7.10.1` + `@prisma/client@7.10.1` + `@prisma/adapter-pg` + Prisma Studio (pin exact; avoid 8 RC)
- Files: Vercel Blob `@vercel/blob@2.9.0`, private store, client upload via `handleUpload`, auth in `onBeforeGenerateToken`
- Auth: passcode + `jose@6.3.0` signed httpOnly cookie, verified in a DAL and every Server Action
- Charts: Recharts v3 via shadcn/ui charts — see [chart-library.md](./chart-library.md)
