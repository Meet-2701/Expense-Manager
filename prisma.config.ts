import dotenv from "dotenv";
import { defineConfig } from "prisma/config";

/**
 * Prisma CLI config (Prisma 7). The CLI does not read `.env*` on its own.
 * `neon deploy` writes `.env.local`, so load that before the usual `.env`.
 * Migrations use the unpooled connection because PgBouncer's transaction
 * pooling cannot hold the session state DDL needs.
 */
dotenv.config({ path: [".env.local", ".env"], quiet: true });
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Read directly instead of prisma/config's `env()` so `prisma generate`
    // still works on a build machine that has no database credentials.
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL ?? "",
  },
});
