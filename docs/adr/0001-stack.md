# Stack: Next 16 + Neon Postgres + Prisma + passcode auth

A single-user expense app must be reachable from a phone away from the dev machine, so it needs hosted persistence and an internet-reachable deploy. We chose **Next.js 16.5 (App Router) on Vercel**, **Neon Postgres**, **Prisma 7.10.1 (pinned)**, a **single passcode → `jose` JWT cookie**, and **Recharts v3** for charts. Neon over Supabase because Supabase's free tier pauses a project after a week of inactivity, which is fatal for an app used sporadically; auth is hand-rolled because Auth.js v5 is still beta and has been folded into Better Auth. There is deliberately **no file storage**: receipt attachments were dropped from v1 on 2026-12-08.

## Considered Options

- **SQLite / Turso** — simplest and free, but reachability from a phone means either shipping a sync layer or running a server; Postgres-as-a-service is less work.
- **Supabase all-in-one** (DB + storage + auth) — fewer dashboards, but the inactivity pause and 500 MB DB cap make it a worse fit for a low-traffic personal tool.
- **Auth.js / Clerk** — Auth.js v5 is beta with an uncertain migration path; Clerk is a third-party dependency and dashboard for exactly one user.
- **Vercel Blob / Cloudflare R2 / Supabase Storage** — considered while receipts were in scope, then dropped with the feature. Worth revisiting only if attachments return; note that Vercel Functions cap request bodies at 4.5 MB (Server Actions at 1 MB), so an upload would have to go browser → storage directly.
- **Prisma 8** — currently a release candidate and its CLI drops `prisma studio`; pin 7.10.1 until 8 is stable.

## Consequences

- `prisma` and `@prisma/client` must be pinned to `7.10.1`; `@latest` resolves to the 8 RC.
- Prisma 7 is Rust-free and requires `@prisma/adapter-pg` plus an explicit client `output`; it does not auto-load `.env`.
- If attachments return, they need a separate storage service and a client-direct upload path — they cannot pass through a Server Action.
- Changing database or auth model later is a real migration — write a new ADR rather than editing this one.
