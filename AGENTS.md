# Expense Manager

Personal expense ledger. Next.js App Router + Neon Postgres + Prisma + passcode auth. One user, ₹ INR, IST.

## Working agreement

- **Branch per feature**: cut `feat/<slug>` from `dev`, merge back into `dev` when the slice works, and merge `dev` → `main` when `dev` is known good. Never commit feature work straight to `main`.
- **No file attachments in v1.** Receipt upload was dropped deliberately — don't reintroduce storage or upload plumbing without a new decision.
- **The plan lives in `.scratch/expense-manager/`**: `map.md` indexes decisions, `issues/NN-*.md` holds one ticket each. Claim a ticket (set `Status: claimed`) before working it, and record the answer on the ticket when done.
- **Version pins are deliberate** (Next 16.5.x, Prisma 7.10.1). Read `docs/adr/0001-stack.md` before bumping either.
- **UI work**: consult the `frontend-design` skill; tokens live in `DESIGN.md` once ticket 05 resolves.
