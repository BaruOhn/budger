-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "archivedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Tag" ADD COLUMN     "archivedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Category_walletId_archivedAt_name_idx" ON "Category"("walletId", "archivedAt", "name");

-- CreateIndex
CREATE INDEX "Tag_walletId_archivedAt_name_idx" ON "Tag"("walletId", "archivedAt", "name");
