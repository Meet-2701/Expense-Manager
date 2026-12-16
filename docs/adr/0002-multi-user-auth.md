# Multi-User Auth: Email/Password + Rotating Access & Refresh Tokens

Following [ADR 0001](./0001-stack.md), Khata grew from a single-user passcode ledger into a multi-user personal ledger shared with up to 15 members on Neon and Vercel free tiers.

## Decision

- **Per-user tenant isolation in Postgres**: Added `users`, `refresh_sessions`, and `auth_rate_limits` tables, plus `user_id` foreign keys on `entries` and `groups` (`ON DELETE RESTRICT`). Every query, cache key/tag (`ledger:${userId}`), and mutation filters strictly by `session.userId`. Categories remain shared presets.
- **Safe legacy owner migration**: Pre-seeded a legacy `'owner'` user (`role = 'owner'`) and set `DEFAULT 'owner'` on `entries.user_id` and `groups.user_id` so all existing ledger data stays intact and legacy single-user deployments on `main` continue inserting without failing `NOT NULL`. The owner transitions once via `/claim` using `PASSCODE_HASH`.
- **15-member signup cap**: `registerMember` acquires a transaction-level PostgreSQL advisory lock (`pg_advisory_xact_lock`) before counting `role = 'member'` rows so concurrent signups cannot exceed `MAX_MEMBERS` (default `15`).
- **Access + rotating refresh tokens with 7-day sliding inactivity**:
  - `khata_access`: 15-minute stateless HS256 JWT (`jose`) verified using a domain-separated HMAC key derived from `AUTH_SECRET`.
  - `khata_refresh`: 32-byte random opaque token stored only as its SHA-256 hash in `refresh_sessions` with `expires_at = now + 7 days`.
  - `proxy.ts` stays 100% Edge-safe (Web Crypto + `jose` via `lib/access-token.ts` with zero `pg`/Prisma imports) so Netlify Edge Functions bundle cleanly. When `khata_access` expires while `khata_refresh` is present, `GET`/`HEAD` page requests redirect through `/api/auth/refresh?next=...` (Node runtime), while `POST` Server Actions (`requireUserForAction`) and API routes rotate tokens inline, enforcing a 10-second concurrent grace window and revoking sessions on reuse outside grace.
- **Injection & brute-force defenses**: Parameterized Prisma queries and tagged-template SQL everywhere (`$queryRawUnsafe` is never used), strict allowlist ID checks (`isSafeId`), scrypt password hashing (`N=16384, r=8, p=1`, 128-char cap + dummy hash on unknown emails), and Postgres-backed rate limits (`auth_rate_limits`).

## Consequences

- `AUTH_SECRET` (32+ chars) is mandatory in production; `PASSCODE_HASH` is optional once the owner claims their account via `/claim`.
- `proxy.ts` executes zero database calls and bundles no Node/`pg`/Prisma code; only `/api/auth/refresh`, `/api/health`, and `requireUserForAction` hit Neon when an access token expires (at most once per 15 minutes of active browsing), preserving Edge compatibility and Neon compute hours on the free tier.
- Signing out or triggering token-reuse detection immediately revokes the session in Postgres, ending access once the short-lived access JWT expires (or immediately on cookie clearance).
