/**
 * The app is single-user and IST-only. "Today" is always the IST calendar
 * date, never the server's local date — Vercel runs in UTC.
 */
export const TIME_ZONE = "Asia/Kolkata";

const isoDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** "2026-12-08" for the current instant in IST. */
export function todayIST(): string {
  return isoDate.format(new Date());
}

/** "2026-12" for the current instant in IST. */
export function currentMonthKey(): string {
  return todayIST().slice(0, 7);
}

/** Half-open [start, end) UTC bounds for a `YYYY-MM` key. */
export function monthRange(monthKey: string): { start: Date; end: Date } {
  const [year, month] = monthKey.split("-").map(Number);
  return {
    start: new Date(Date.UTC(year, month - 1, 1)),
    end: new Date(Date.UTC(year, month, 1)),
  };
}

export function isValidMonthKey(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}
