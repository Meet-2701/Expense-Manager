-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('owner', 'member');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "email" TEXT,
    "name" TEXT NOT NULL,
    "password_hash" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'member',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "users_member_credentials_check" CHECK ("role" = 'owner' OR ("email" IS NOT NULL AND "password_hash" IS NOT NULL)),
    CONSTRAINT "users_email_lowercase_check" CHECK ("email" IS NULL OR "email" = LOWER("email"))
);

-- Pre-seed the legacy owner account so existing entries & groups remain safely owned
-- and legacy single-user inserts from `main` continue working via DEFAULT 'owner'.
INSERT INTO "users" ("id", "name", "role", "created_at", "updated_at")
VALUES ('owner', 'Owner', 'owner', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;

-- CreateTable
CREATE TABLE "refresh_sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "current_token_hash" TEXT NOT NULL,
    "previous_token_hash" TEXT,
    "rotated_at" TIMESTAMPTZ(3),
    "last_activity_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),
    "user_agent" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_rate_limits" (
    "key" TEXT NOT NULL,
    "failures" INTEGER NOT NULL DEFAULT 0,
    "window_start" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "auth_rate_limits_pkey" PRIMARY KEY ("key")
);

-- AlterTable
ALTER TABLE "groups" ADD COLUMN "user_id" TEXT NOT NULL DEFAULT 'owner';

-- AlterTable
ALTER TABLE "entries" ADD COLUMN "user_id" TEXT NOT NULL DEFAULT 'owner';

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_sessions_current_token_hash_key" ON "refresh_sessions"("current_token_hash");

-- CreateIndex
CREATE INDEX "refresh_sessions_previous_token_hash_idx" ON "refresh_sessions"("previous_token_hash");

-- CreateIndex
CREATE INDEX "refresh_sessions_user_id_revoked_at_idx" ON "refresh_sessions"("user_id", "revoked_at");

-- CreateIndex
CREATE INDEX "refresh_sessions_expires_at_idx" ON "refresh_sessions"("expires_at");

-- CreateIndex
CREATE INDEX "auth_rate_limits_window_start_idx" ON "auth_rate_limits"("window_start");

-- CreateIndex
CREATE INDEX "groups_user_id_deleted_at_created_at_idx" ON "groups"("user_id", "deleted_at", "created_at");

-- CreateIndex
CREATE INDEX "entries_user_id_deleted_at_date_idx" ON "entries"("user_id", "deleted_at", "date");

-- CreateIndex
CREATE INDEX "entries_user_id_deleted_at_group_id_idx" ON "entries"("user_id", "deleted_at", "group_id");

-- CreateIndex
CREATE INDEX "entries_user_id_direction_date_idx" ON "entries"("user_id", "direction", "date");

-- AddForeignKey
ALTER TABLE "refresh_sessions" ADD CONSTRAINT "refresh_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "groups" ADD CONSTRAINT "groups_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entries" ADD CONSTRAINT "entries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
