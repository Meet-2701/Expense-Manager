import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth-guard";
import { db } from "@/lib/db";

/**
 * Liveness + database round-trip, scoped to the authenticated user.
 */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [entries, categories] = await Promise.all([
      db.entry.count({ where: { userId: session.userId, deletedAt: null } }),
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
        message:
          process.env.NODE_ENV === "production"
            ? "Database unreachable"
            : error instanceof Error
              ? error.message
              : "unknown error",
      },
      { status: 500 },
    );
  }
}

// The ledger is live data: never prerender or cache it.
export const dynamic = "force-dynamic";
