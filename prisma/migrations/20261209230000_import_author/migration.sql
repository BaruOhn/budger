-- Autor rozpracovaného importu (NEW-8 S4): kdo výpis nahrál. Dosavadní
-- importy nahrál vlastník peněženky. Po smazání účtu autora NULL.

-- AlterTable
ALTER TABLE "TransactionImport" ADD COLUMN     "createdById" TEXT;

-- AddForeignKey
ALTER TABLE "TransactionImport" ADD CONSTRAINT "TransactionImport_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Doplnění autora: vlastník peněženky.
UPDATE "TransactionImport" AS record SET "createdById" = member."userId"
FROM "WalletMember" AS member
WHERE member."walletId" = record."walletId" AND member."role" = 'OWNER';
