# Implement ESLint and resolve all lint issues

Type: chore
Status: resolved
Blocked by: —

## Question

Implement ESLint in this project and resolve all errors and warnings reported by the linter while keeping everything working. Create a new human-readable, work-related branch (`feat/setup-eslint`) cut from `dev`, merge into `dev` only, and follow human-readable work-related branch naming going forward.

## Answer

Implemented on `feat/setup-eslint` and merged into `dev` only (not `main`, not pushed):

- **Packages (`package.json`, `package-lock.json`)**: Installed `eslint@^9.39.5` and `eslint-config-next@16.5.1` (pinned to match `next@16.5.1`). ESLint 9 is used because bundled plugins (`eslint-plugin-react`, `eslint-plugin-import`, `eslint-plugin-jsx-a11y`) declare peer dependencies up to ESLint `^9`. Added `"lint": "eslint ."` script.
- **Config (`eslint.config.mjs`)**: Added Next.js 16 flat config with `eslint-config-next/core-web-vitals`, `eslint-config-next/typescript`, `^_`-prefixed unused var ignore patterns for `@typescript-eslint/no-unused-vars`, and `globalIgnores` including `lib/generated/**`.
- **Branch naming convention (`AGENTS.md`, `.scratch/expense-manager/map.md`)**: Updated branch workflow notes to require work-related, human-readable branch names (e.g. `feat/<slug>`, `fix/<slug>` such as `feat/setup-eslint`) cut from `dev`.
- **Lint fixes (7 errors, 1 warning → 0 errors, 0 warnings; no `eslint-disable` comments)**:
  - `postcss.config.mjs`: Named the default-exported config object (`import/no-anonymous-default-export`).
  - `components/skeleton.tsx`: Removed unused `forwardRef` import (`@typescript-eslint/no-unused-vars`).
  - `components/category-chart.tsx`: Replaced mount `useEffect`/`setState` with `useSyncExternalStore` (`react-hooks/set-state-in-effect`).
  - `components/theme-toggle.tsx`: Replaced mount `useEffect`/`setState` with `useSyncExternalStore` backed by a module listener set (`react-hooks/set-state-in-effect`).
  - `components/entry-list.tsx`: Moved `setSeconds(UNDO_SECONDS)` from `useEffect` into `confirmDelete()` (`react-hooks/set-state-in-effect`).
  - `components/month-picker.tsx`: Replaced synced state `useEffect` with `useOptimistic` updated inside `startTransition` (`react-hooks/set-state-in-effect`).
  - `components/ui/date-picker.tsx`: Replaced synced `view` state `useEffect` with derived `value` month plus an optional `browsedView` override (`react-hooks/set-state-in-effect`).
  - `components/use-pending-pathname.ts`: Replaced reset `useEffect` with previous-render `pathname` state comparison (`react-hooks/set-state-in-effect`).
- **Verified**: `npx eslint . --max-warnings=0`, `npm run lint`, `npm run typecheck`, and `npm run build` all exited with code 0 and zero errors or warnings.
