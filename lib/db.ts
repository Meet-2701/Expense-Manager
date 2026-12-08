import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL is missing. Run `neon deploy` (or copy .env.example) before starting the app.",
  );
}

function createClient() {
  // Pooled Neon connection. PgBouncer handles the fan-in; Prisma talks to it
  // through the pg driver adapter (Prisma 7 has no Rust query engine).
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
}

const globalForPrisma = globalThis as unknown as {
  prisma?: ReturnType<typeof createClient>;
};

// Dev hot-reload would otherwise open a new pool on every edit.
export const db = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
