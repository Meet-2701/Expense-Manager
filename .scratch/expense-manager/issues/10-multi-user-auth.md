# Multi-user authentication, 15-member cap, and access/refresh tokens

Type: feature
Status: resolved
Blocked by: —

## Question

Move Khata from single-passcode auth to per-user email/password signup & login while preserving existing owner entries in Neon, capping total new member accounts at 15, preventing SQL/auth injection, and using access + refresh tokens with a 7-day inactivity timeout.

## Answer

Implemented on `feat/multi-user-auth` and merged to `dev`:

- **Schema & Safe Migration**: Added `20261216110000_add_multi_user_auth` creating `UserRole`, `users`, `refresh_sessions`, and `auth_rate_limits`, pre-seeding `id = 'owner'`, and adding `user_id DEFAULT 'owner'` to `groups` and `entries`. Snapshotted Neon (`snap-restless-hall-bi7zbki8`) beforehand; all 45 entries (19 live) and 2 groups (1 live) stayed intact under `'owner'`.
- **Signup Cap & Claim**: New users sign up at `/signup` (capped at `15` members under a Postgres transaction advisory lock, then redirected to `/login?registered=1`). The existing owner claims their legacy data once at `/claim` using `PASSCODE_HASH`.
- **Tokens & 7-Day Inactivity**: `khata_access` (15m HS256 JWT) + `khata_refresh` (opaque SHA-256-hashed rotating token in `refresh_sessions`, sliding 7-day `expires_at`). `proxy.ts` silently rotates expired access tokens, forwards cookies upstream for same-request Server Components/Actions, and enforces 10s concurrent grace + reuse revocation.
- **Tenant & Cache Isolation**: `lib/ledger.ts`, `lib/entries.ts`, `lib/cached-ledger.ts`, `app/entries/actions.ts`, `/api/health`, and all pages scope every read, cache key/tag (`ledger:${userId}`), and write to `session.userId`.
- **Security**: Strict validation (`lib/validation.ts`), Postgres rate limiting (`lib/rate-limit.ts`), constant-time password checks with dummy scrypt hash (`lib/passcode.ts`), same-origin checks on `/api/auth/*`, and HTTP security headers in `next.config.ts`.
