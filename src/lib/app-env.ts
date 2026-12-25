/**
 * Distinguishes production (`main`) from preview/local dev builds so both
 * can be installed side-by-side on mobile without mixing them up.
 */
export const IS_DEV_APP =
  (process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.VERCEL_ENV) !== "production";

export const APP_NAME = IS_DEV_APP ? "Khata Dev" : "Khata";
export const APP_FULL_NAME = IS_DEV_APP
  ? "Khata Dev — expense ledger"
  : "Khata — expense ledger";
export const APP_TITLE = IS_DEV_APP
  ? "Khata Dev · expense ledger"
  : "Khata · expense ledger";
export const APP_ICON = IS_DEV_APP ? "/icon-dev.png" : "/icon.png";
