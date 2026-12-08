import { NextResponse } from "next/server";
import { db } from "@/lib/db";

/**
 * Liveness + database round-trip, for a deploy check or `curl`.
 * Protected by the same passcode gate as every other route.
 */
export async function GET() {
  try {
    const [entries, categories] = await Promise.all([
      db.entry.count({ where: { deletedAt: null } }),
      db.category.count(),
    ]);

    return NextResponse.json({
      status: "ok",
      database: "reachable",
      entries,
      categories,
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        database: "unreachable",
        message: error instanceof Error ? error.message : "unknown error",
      },
      { status: 500 },
    );
  }
}

// The ledger is live data: never prerender or cache it.
export const dynamic = "force-dynamic";
