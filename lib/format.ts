const inr = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

/** Paise → "₹1,23,456" */
export function formatINR(paise: number): string {
  return `₹${inr.format(Math.round(paise / 100))}`;
}

/** Paise → "+₹1,23,456" / "−₹1,234" using a real minus sign. */
export function formatSignedINR(paise: number): string {
  const sign = paise < 0 ? "−" : "+";
  return `${sign}${formatINR(Math.abs(paise))}`;
}

/** "2026-12" → "December 2026" */
export function monthLabel(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** "2026-12" → "Dec" */
export function shortMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-IN", {
    month: "short",
    timeZone: "UTC",
  });
}

/** "2026-12-08" → "8 Dec" */
export function dayLabel(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}
