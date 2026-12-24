# Change password from user name in header menu

Type: feature
Status: resolved
Blocked by: —

## Question

Give signed-in users an option to change their password when clicking their name in the header menu. Implement on a new feature branch (`feat/change-password`) cut from `dev` and merge into `dev` only.

## Answer

Implemented on `feat/change-password` and merged into `dev` only (not `main`, not pushed):

- **Validation (`lib/validation.ts`)**: Added `parseChangePasswordForm` enforcing current password presence/length cap, `validateNewPassword` rules (8–128 chars, letter + number, confirmation match), and NFKC-normalized difference from the current password.
- **Auth helper (`lib/auth.ts`)**: Added `changeUserPassword`, verifying the current password in constant time via scrypt, hashing the new password outside the DB transaction, then atomically updating `passwordHash` (guarded against concurrent changes) and revoking all active `refresh_sessions` for that user. No schema migration needed.
- **Server Action (`app/login/actions.ts`)**: Added `changePassword` using `requireUserForAction`, Postgres-backed rate limiting (15/15m per IP, 5/15m per user), clearing the user bucket on success, and minting a fresh session cookie pair so the current browser stays signed in while other devices are signed out.
- **UI (`components/auth-forms.tsx`, `components/change-password-dialog.tsx`, `components/site-header.tsx`)**: Exported `PasswordField` with optional `inputRef`, created the glass modal `ChangePasswordDialog`, and made the user's name/email block in `SiteHeader`'s menu a clickable button labeled "Change password". Rendered the modal outside `<header>` (to avoid the `backdrop-filter` containing block) and conditionally mounted it so state resets on reopen. `proxy.ts` remains untouched.
- **Verified**: `npm run typecheck` and `npm run build` pass cleanly; throwaway DB-backed script passed all 6 validation checks and 9 DB checks (wrong current password rejected without revoking sessions, valid change updates password and revokes both prior sessions, fresh session verifies, baseline owner/member counts unchanged: `entries=44/73, groups=1/2, members=0`).
