-- Autor záznamů (NEW-8 S4): kdo přidal transakci, pravidelný plán,
-- rozpočet nebo cíl spoření. Dosavadní záznamy přidal vlastník
-- peněženky (sdílení dřív neexistovalo). Po smazání účtu autora NULL.

-- AlterTable
ALTER TABLE "Budget" ADD COLUMN     "createdById" TEXT;

-- AlterTable
ALTER TABLE "RecurringTransaction" ADD COLUMN     "createdById" TEXT;

-- AlterTable
ALTER TABLE "SavingsGoal" ADD COLUMN     "createdById" TEXT;

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "createdById" TEXT;

-- AddForeignKey
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecurringTransaction" ADD CONSTRAINT "RecurringTransaction_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Budget" ADD CONSTRAINT "Budget_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavingsGoal" ADD CONSTRAINT "SavingsGoal_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Doplnění autora: vlastník peněženky.
UPDATE "Transaction" AS record SET "createdById" = member."userId"
FROM "WalletMember" AS member
WHERE member."walletId" = record."walletId" AND member."role" = 'OWNER';

UPDATE "RecurringTransaction" AS record SET "createdById" = member."userId"
FROM "WalletMember" AS member
WHERE member."walletId" = record."walletId" AND member."role" = 'OWNER';

UPDATE "Budget" AS record SET "createdById" = member."userId"
FROM "WalletMember" AS member
WHERE member."walletId" = record."walletId" AND member."role" = 'OWNER';

UPDATE "SavingsGoal" AS record SET "createdById" = member."userId"
FROM "WalletMember" AS member
WHERE member."walletId" = record."walletId" AND member."role" = 'OWNER';
