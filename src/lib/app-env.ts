/**
 * Distinguishes production (`main`) from dev/preview builds so both
 * can be installed side-by-side on mobile without mixing them up.
 *
 * `NEXT_PUBLIC_APP_ENV` is resolved at build time in `next.config.ts` from
 * explicit override, hosting deploy context/branch (Netlify, Vercel, etc.),
 * or the local git branch.
 */
export const IS_DEV_APP = process.env.NEXT_PUBLIC_APP_ENV !== "production";

export const APP_NAME = IS_DEV_APP ? "Khata Dev" : "Khata";
export const APP_FULL_NAME = IS_DEV_APP
  ? "Khata Dev — expense ledger"
  : "Khata — expense ledger";
export const APP_TITLE = IS_DEV_APP
  ? "Khata Dev · expense ledger"
  : "Khata · expense ledger";
export const APP_ICON = IS_DEV_APP ? "/icon-dev.png" : "/icon.png";
