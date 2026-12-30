# Clean up agent dot-folders and organize folder structure

Type: chore
Status: resolved
Blocked by: —

## Question

Remove the redundant AI-agent dot-folders (`.devin`, `.hermes`, `.adal`, etc.) and junction wrapper folders (`data/`, `skills/`) from the project root, track the canonical `.agents/skills/frontend-design/` files in git, and reorganize the repository into a clean, professional Next.js 16 `src/` + `docs/` layout on `chore/clean-folder-structure` cut from `dev`, then merge back into `dev`.

## Answer

Implemented on `chore/clean-folder-structure` and merged into `dev` only (not `main`, not pushed):

- **Junction & dot-folder cleanup**: Verified zero regular files existed inside all 51 redundant wrapper directories (49 untracked agent dot-folders plus `data/` and tracked `skills/`), safely unlinked all 51 NTFS junctions and removed 103 empty directories without affecting canonical `.agents/skills/frontend-design/` (`SKILL.md` 9,461 bytes, `LICENSE.txt` 10,351 bytes). Removed `skills/` and `skills-lock.json` from git, updated `.gitignore` to un-ignore `!/.agents/` and drop `/data/`, and tracked `.agents/skills/frontend-design/`.
- **Source & docs layout**:
  - Moved `app/`, `components/`, `lib/`, and `proxy.ts` into `src/` (`src/app`, `src/components`, `src/lib`, `src/proxy.ts`).
  - Moved `DESIGN.md` and `GLOSSARY.md` into `docs/`.
  - Added a concise project `README.md` at the repo root documenting the new layout, setup steps, scripts, and docs links.
- **Path & config updates**:
  - `tsconfig.json`: `@/*` → `./src/*`.
  - `prisma/schema.prisma`: generated client output → `../src/lib/generated/prisma`.
  - `prisma/seed.ts`: imported Prisma client from `../src/lib/generated/prisma/client`.
  - `eslint.config.mjs`: ignored `src/lib/generated/**`.
  - `.gitignore`: updated `/lib/generated/` → `/src/lib/generated/`.
  - `scripts/e2e.mts` & `scripts/hash-passcode.mjs`: updated relative imports from `../lib/...` → `../src/lib/...`.
  - `docs/DESIGN.md`, `AGENTS.md`, `.scratch/expense-manager/map.md`: updated moved doc/CSS references (Next.js auto-generated rule blocks in `AGENTS.md` kept untouched).
- **Verified**: `npx prisma generate`, `npm run build` (routes + `ƒ Proxy (Middleware)` detected), `npm run typecheck`, `npx eslint . --max-warnings=0`, and `node --check scripts/hash-passcode.mjs` all exited with code 0 and zero errors or warnings.
