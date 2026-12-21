# Entry form auto-saves, date resets to today, spurious "7 days inactive" logout

Type: bug
Status: resolved
Blocked by: —

## Question

Reports from a morning entry session: (1) entry sometimes saves without clicking Save, apparently when choosing a date; (2) chosen date sometimes becomes today; (3) saving is slow; (4) login page appeared mid-entry claiming 7 days of inactivity, despite active use (access 15m + rotating refresh, 7-day sliding inactivity should apply).

## Diagnosis

- **(1)+(2) Implicit form submission.** `components/entry-form.tsx`: amount input guards Enter (moves focus to note), but the note input is a bare text input inside `<form action>`. Once amount+category make the submit button enabled, Enter in Note (or mobile keyboard Done) triggers HTML implicit submission — saving immediately with whatever date state holds, i.e. the default today if the picker hasn't been used yet, or before the intended date tap.
- **(4) Reuse-revocation cliff + misleading reason.** `app/api/auth/refresh/route.ts` and `lib/auth-guard.ts` map `expired|revoked|reused` all to `/login?reason=expired` ("Signed out after 7 days of inactivity"). `lib/session.ts` revokes the entire session when a previous-generation refresh token is presented >10s after rotation ("reused"). With `prefetch={true}` links everywhere and slow cold starts (#3), a delayed duplicate request carrying the old token easily lands outside 10s, revoking the session in DB; all subsequent requests then show the 7-day message regardless of actual activity. Also `requireUser()` always redirects to `/api/auth/refresh?next=%2F`, discarding the current path (e.g. `/add`), so a mid-entry refresh loses the half-filled form (fresh mount = today date — compounding #2).
- **(3) Slow save.** Mostly serverless/Neon cold-start latency; code-side, `insertEntry`/`updateEntryById` await category and group existence checks sequentially.

## Fix plan

- Enter in Note moves focus to the date trigger instead of submitting; DatePicker month navigation uses single functional state (no stale-closure view).
- Previous-generation refresh token is benign at any age while the session is unexpired (issue access, slide expiry, never revoke); only genuine DB expiry shows the 7-day message, revoked/reused shows a generic signed-out message.
- `proxy.ts` forwards `x-khata-path` so `requireUser()` preserves the destination through refresh.
- Parallelize category/group existence checks in entry insert/update.

## Answer

Implemented on `fix/entry-autosubmit-session-race`, merged into `dev`:

- **Implicit submission fixed**: Enter in Note now moves focus to the date trigger (`entry-date`) instead of submitting; DatePicker month navigation is a single functional state update.
- **Session race fixed**: presenting the immediately previous refresh token no longer revokes the session at any age (theft detection for that one case traded for not logging out active users on slow/concurrent requests — prefetch-heavy UI + cold starts made the old 10s cliff fire in normal use). Only genuine 7-day DB expiry shows "7 days of inactivity"; revoked sessions show a generic signed-out message. `proxy.ts` forwards `x-khata-path` so `requireUser()` preserves destinations like `/add` through refresh.
- **Save latency**: category/group existence checks run in parallel (`Promise.all`) in insert/update. Remaining latency is mostly serverless/Neon cold start, not app code.
- **Verified**: `typecheck` + production `build` pass; prod smoke (`/login?reason=revoked` message, `/add` unauth redirect); DB-backed throwaway-session test — stale previous token 1 day after rotation returns ok with session unrevoked and current token still valid (test user deleted after).
- **Residual edge**: a request presenting a token two rotations old is still "invalid" and its failure response clears auth cookies; requires an in-flight request spanning two rotations (>15 min of access expiries), judged rare.
