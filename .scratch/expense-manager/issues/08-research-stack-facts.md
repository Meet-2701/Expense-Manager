# Research: Next.js stack facts

Type: research
Status: resolved
Blocked by: —

## Question

Which current versions and platform constraints apply to a solo Next.js expense app on Vercel — mutations, file uploads, Postgres hosting, ORM, and single-user auth?

## Answer

Resolved 2026-12-08. Full brief with sources: [research/stack-facts.md](../research/stack-facts.md).

Headlines that changed the plan:
- Next.js stable is **16.5.1**; async `params`/`cookies()` are mandatory, `middleware.ts` → `proxy.ts`, Turbopack default.
- Vercel Functions cap request bodies at **4.5 MB** (Server Actions **1 MB**), so receipts must upload browser → Blob directly.
- **Neon** over Supabase: Supabase free projects pause after a week of inactivity.
- **Prisma 7.10.1 pinned** (`@latest` is an 8.0 RC without `prisma studio`), plus `@prisma/adapter-pg`.
- Auth: passcode + `jose` httpOnly cookie; **avoid Auth.js** (v5 beta, folded into Better Auth).
