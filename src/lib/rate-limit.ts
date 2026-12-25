import { createHash } from "node:crypto";
import { db } from "./db";

const PRUNE_OLDER_THAN_MS = 24 * 60 * 60 * 1000;

/**
 * Hashes a scope and identifier parts so raw emails or client IPs are never
 * written to the database rate-limit table.
 */
export function hashRateLimitKey(scope: string, ...parts: string[]): string {
  const digest = createHash("sha256")
    .update([scope, ...parts].join("\0"))
    .digest("hex");
  return `${scope}:${digest}`;
}

/** Extracts a bounded client IP identifier from trusted proxy headers. */
export function getClientIp(headerList: Headers): string {
  const forwarded = headerList.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = headerList.get("x-real-ip")?.trim();
  const raw = forwarded || realIp || "local";
  return raw.replace(/\s+/g, "").slice(0, 64) || "local";
}

export async function isRateLimited(
  key: string,
  limit: number,
  windowMs: number,
): Promise<boolean> {
  const bucket = await db.authRateLimit.findUnique({
    where: { key },
    select: { failures: true, windowStart: true },
  });
  if (!bucket) return false;
  if (Date.now() - bucket.windowStart.getTime() > windowMs) {
    return false;
  }
  return bucket.failures >= limit;
}

export async function recordRateLimitFailure(
  key: string,
  windowMs: number,
): Promise<number> {
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowMs);

  const rows = await db.$queryRaw<{ failures: number }[]>`
    INSERT INTO "auth_rate_limits" ("key", "failures", "window_start", "updated_at")
    VALUES (${key}, 1, ${now}, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "failures" = CASE
        WHEN "auth_rate_limits"."window_start" < ${cutoff} THEN 1
        ELSE "auth_rate_limits"."failures" + 1
      END,
      "window_start" = CASE
        WHEN "auth_rate_limits"."window_start" < ${cutoff} THEN ${now}
        ELSE "auth_rate_limits"."window_start"
      END,
      "updated_at" = ${now}
    RETURNING "failures"
  `;

  if (Math.random() < 0.05) {
    const pruneCutoff = new Date(now.getTime() - PRUNE_OLDER_THAN_MS);
    void db.authRateLimit
      .deleteMany({ where: { windowStart: { lt: pruneCutoff } } })
      .catch(() => {});
  }

  return rows[0]?.failures ?? 1;
}

export async function clearRateLimit(key: string): Promise<void> {
  await db.authRateLimit.deleteMany({ where: { key } });
}
