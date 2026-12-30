# Expense Manager

Personal expense ledger. Next.js App Router + Neon Postgres + Prisma + passcode auth. One user, ₹ INR, IST.

## Working agreement

- **Branch per feature**: cut a work-related, human-readable branch (e.g. `feat/<slug>` or `fix/<slug>` such as `feat/setup-eslint` or `fix/login-redirect`, never cryptic or opaque names) from `dev`, merge back into `dev` when the slice works, and merge `dev` → `main` when `dev` is known good. Never commit feature work straight to `main`.
- **No file attachments in v1.** Receipt upload was dropped deliberately — don't reintroduce storage or upload plumbing without a new decision.
- **The plan lives in `.scratch/expense-manager/`**: `map.md` indexes decisions, `issues/NN-*.md` holds one ticket each. Claim a ticket (set `Status: claimed`) before working it, and record the answer on the ticket when done.
- **Version pins are deliberate** (Next 16.5.x, Prisma 7.10.1). Read `docs/adr/0001-stack.md` before bumping either.
- **UI work**: consult the `frontend-design` skill; tokens live in `docs/DESIGN.md` once ticket 05 resolves.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
