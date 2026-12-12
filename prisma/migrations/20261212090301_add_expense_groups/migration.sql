-- AlterTable
ALTER TABLE "entries" ADD COLUMN     "group_id" TEXT;

-- CreateTable
CREATE TABLE "groups" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "groups_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "groups_deleted_at_created_at_idx" ON "groups"("deleted_at", "created_at");

-- CreateIndex
CREATE INDEX "entries_deleted_at_group_id_idx" ON "entries"("deleted_at", "group_id");

-- CreateIndex
CREATE INDEX "entries_group_id_idx" ON "entries"("group_id");

-- AddForeignKey
ALTER TABLE "entries" ADD CONSTRAINT "entries_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "groups"("id") ON DELETE SET NULL ON UPDATE CASCADE;
