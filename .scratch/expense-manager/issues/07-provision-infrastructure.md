# Provision hosting, repo and secrets

Type: task
Status: in progress
Blocked by: —

## Question

Stand up the accounts and repository the build needs. Mostly HITL: the agent hands a precise checklist, the user performs the account steps, and the agent verifies.

- **Neon**: create a project + database; copy the pooled connection string and the direct one (migrations).
- **Vercel**: create/link the project; add `DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `PASSCODE_HASH`.
- **Passcode**: the user chooses it and sets the env var themselves; only a hash is stored. It must not be sent through chat.
- **Git**: `git init`, create `dev` and `main`, and decide the GitHub remote + repo name. Working rule: one `feat/<slug>` branch per feature → `dev` → `main`.
- Confirm whether Vercel deploys from `dev` (preview) with `main` as production.

No file/blob storage: attachments were dropped from v1.

## Answer

**Neon — done.** The CLI is installed and authenticated; `neon init` linked the existing project and `neon deploy` wrote the branch variables to `.env.local`:

| Variable | Used by |
| --- | --- |
| `DATABASE_URL` | the app at runtime (pooled, PgBouncer) |
| `DATABASE_URL_UNPOOLED` | Prisma migrations and the seed (direct) |
| `NEON_BRANCH`, `NEON_BRANCH_ID`, `NEON_FUNCTION_HOST_SUFFIX` | Neon CLI / future services |

Project `green-cloud-37215922`, org `org-snowy-shape-27552128`, branch `production` (`br-old-wave-bi2n2yad`), region `ap-southeast-1`. Migration `20261208052056_init` applied and `npm run db:seed` loaded 8 categories + 25 entries. `neon.ts` holds the branch policy (non-default branches expire after 7 days).

**Git — pushed.** `git init`, remote `origin` → `https://github.com/Meet-2701/Expense-Manager.git`. `main`, `dev` and `feat/persistence-and-auth` are on the remote and tracking.

**Still the user's:** Vercel is not linked (needs their account). Add `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `AUTH_SECRET`, `PASSCODE_HASH` there, and run `npm run passcode:hash` locally to mint the last two — the passcode itself never goes through chat. Then confirm `dev` → preview and `main` → production.

**Auth gate:** `proxy.ts` redirects anonymous traffic to `/login`; `lib/auth-guard.ts` protects every page and Server Action; the session is a `jose` HS256 httpOnly cookie (30 days) and the passcode is stored only as a scrypt hash. Production refuses to serve (503) while `PASSCODE_HASH`/`AUTH_SECRET` are missing; development lets you in so the app is usable before secrets exist. Five wrong tries in ten minutes are throttled per instance.

**Hash format is `scrypt:N:r:p:salt:key`, not `$`-separated.** Next.js pipes every `.env.local` value through `@next/env`'s expander, which rewrites `$name` to an empty string when no such variable exists — a `scrypt$16384$…` hash arrives in the app mangled, `authConfigured()` returns false and the gate silently opens. Verified: the `$` form reached the running app with all `$` stripped (130 → 88 chars). `verifyPasscodeHash()` still accepts the legacy `$` form; only the emitted format changed.
