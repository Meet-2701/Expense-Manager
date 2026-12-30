# Map: Expense Manager v1

## Destination

A working, deployed v1 of a personal expense ledger, used from phone and desktop: a month list, give/get **Entries** with category, note and date, and a category-analysis view of where the money goes.

## Notes

- **Domain**: personal finance / expense ledger. One user, India (IST). Currency ₹ INR, dates `dd MMM yyyy`. See [GLOSSARY.md](../../docs/GLOSSARY.md).
- **Repo state**: initialised and committed (`main`, `dev`, feature branches). Neon project linked; schema migrated and seeded.
- **Skills every session should consult**: `frontend-design` for any visual work; `grilling` + `domain-modeling` for decision tickets; `research` for research tickets.
- **Locked stack**: Next 16.5.x App Router (Turbopack, async `params`, `proxy.ts`), Neon Postgres, Prisma 7.10.1 pinned + `@prisma/adapter-pg`, multi-user email/password + access/refresh cookie auth (`jose` + Neon `refresh_sessions`), Recharts v3 via shadcn/ui charts, Tailwind. Rationale: [ADR 0001](../../docs/adr/0001-stack.md) · [ADR 0002](../../docs/adr/0002-multi-user-auth.md).
- **No file uploads in v1** — receipt attachments were dropped on 2026-12-08. So no Blob/storage dependency, and the 4.5 MB function limit is irrelevant for now.
- **Research already gathered — do not re-run**: [stack facts](./research/stack-facts.md) · [chart library](./research/chart-library.md).
- **Branching**: work-related, human-readable branches (e.g. `feat/<slug>` or `fix/<slug>` such as `feat/setup-eslint`) cut from `dev` → `dev` → `main`. See [AGENTS.md](../../AGENTS.md).
- **Execution override**: this map carries execution. Decision tickets resolve first; once the route is clear, build slices become `task` tickets and are worked in order.
- **Working rules**: one ticket per session (research excepted), claim before working, record the answer on the ticket, append one line to Decisions so far.

## Decisions so far

Locked during charting (the Q1–Q7 grill):

- **Destination** — working deployed v1, not merely a spec.
- **Months are derived, not authored** — the home screen browses by month; a month exists because Entries are dated in it.
- **Direction** — `give` = money out (spend), `get` = money in (income/refund); month net = get − give = saved.
- **Category** — required on `give`, optional on `get`; needed because the analysis view is unanswerable without it.
- **Auth** — Multi-user email/password with 15-member signup cap, one-time legacy owner claim via `/claim`, 15m `jose` HS256 access cookie (`khata_access`) + rotating SHA-256-hashed refresh token (`khata_refresh`) with 7-day sliding inactivity expiry. See [multi-user auth](./issues/10-multi-user-auth.md).
- **Stack** — confirmed against [stack facts](./research/stack-facts.md).
- **Visual direction** — "calm, precise, numbers-first": the amount is the loudest thing on screen, chrome recedes, red/green reserved for money direction. Responsive on mobile and desktop, real dark mode, app-like on mobile.

Ticket resolutions:

- [Research: Next.js stack facts](./issues/08-research-stack-facts.md): Next 16.5.1, Neon, Prisma 7.10.1 pinned, passcode + `jose`; details in [stack facts](./research/stack-facts.md).
- [Research: chart library choice](./issues/09-research-chart-library.md): Recharts v3 via shadcn/ui charts; details in [chart library](./research/chart-library.md).
- [Entry lifecycle](./issues/01-entry-lifecycle.md): editable, soft delete + undo, future dates allowed, paise, no audit trail.
- [Month balance semantics](./issues/02-month-balance.md): month-scoped nets only, no running balance, no opening balance, no hiding; newest first.
- [Analysis view scope](./issues/03-analytics-scope.md): category breakdown per Month only; no trend, no budget; presets + custom categories.
- [Delivery target](./issues/04-delivery-target.md): responsive web + PWA manifest, no offline; app-like mobile shell.
- [Design direction](./issues/05-design-direction.md): ledger page, not dashboard cards; tokens in [DESIGN.md](../../docs/DESIGN.md).
- [Schema and migrations](./issues/06-schema-and-migrations.md): `categories` + `entries`, paise integers, `date` as a calendar date, soft delete, migration applied to Neon.
- [Provisioning](./issues/07-provision-infrastructure.md): Neon linked and seeded, git pushed to GitHub, passcode set locally; Vercel remains with the user.
- [Multi-user auth](./issues/10-multi-user-auth.md): Per-user email/password accounts (15-member cap), rotating access/refresh tokens with 7-day inactivity expiry, owner claim flow, and tenant-isolated queries/cache.
- [Change password](./issues/12-change-password.md): Clickable user name in header menu opens a change-password dialog; verifies current password via scrypt, revokes other devices' sessions, mints a fresh session for the current browser.
- [Setup ESLint](./issues/13-setup-eslint.md): Configured Next.js 16 flat ESLint (`eslint@^9.39.5`, `eslint-config-next@16.5.1`), added `npm run lint`, resolved all 7 errors and 1 warning without `eslint-disable`, and recorded human-readable branch naming rules.
- [Clean folder structure](./issues/14-clean-folder-structure.md): Removed 51 redundant skill-junction wrapper directories (49 agent dot-folders + `data/` + `skills/`) and `skills-lock.json`, tracked canonical `.agents/skills/frontend-design/` in git, moved app source into `src/` (`src/app`, `src/components`, `src/lib`, `src/proxy.ts`), consolidated `DESIGN.md`/`GLOSSARY.md` into `docs/`, and added `README.md`.

## Build progress

- **Done**: scaffold, month list, month detail with soft delete + undo, entry form writing through a Server Action, category analysis, custom groups, entry editing, `/api/health`, PWA manifest, empty states, multi-user auth with 15-member cap & rotating access/refresh tokens.
- **Next**: edit an existing Entry, add-a-category UI (the model supports it, the form does not yet), Vercel deploy, then the deferred list below.

## Not yet specified

- Build slices: app scaffold, month list, entry form, analysis view, passcode gate, empty/error states.
- Search or filter inside a Month.
- CSV export, and importing from an existing spreadsheet.
- Recurring Entries (rent, subscriptions).
- Suggested categories.
- Reminders / notifications.
- **Receipt / file attachments** — dropped from v1 on 2026-12-08; revisit after v1 ships.

## Out of scope

- Shared ledger collaboration / splitwise-style settlements across users (each user has an isolated private ledger).
- Lending / udhaar tracking (Khatabook's core) — this is an expense ledger, not a khata.
- Bank sync or statement parsing.
- Native iOS/Android apps.
- Multi-currency and i18n.
- Khatabook-style SMS/WhatsApp reminders.
