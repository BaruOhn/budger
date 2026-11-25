-- SAV-1: vklady do spoření jsou transakce (rozhodnutí 2).
-- Tabulka SavingsContribution zaniká. Vklad ("deposit") a výběr ("withdrawal")
-- jsou transakce bez kategorie navázané na cíl spoření.

-- AlterTable
ALTER TABLE "Transaction" ADD COLUMN     "savingsGoalId" TEXT,
ALTER COLUMN "categoryId" DROP NOT NULL;

-- Každý dosavadní vklad se převede na transakci typu "deposit"
-- se stejným ID, částkou, datem a časy vytvoření a úpravy.
INSERT INTO "Transaction" ("id", "amount", "type", "date", "note", "walletId", "categoryId", "savingsGoalId", "createdAt", "updatedAt")
SELECT
  sc."id",
  sc."amount",
  'deposit',
  sc."date",
  NULL,
  g."walletId",
  NULL,
  g."id",
  sc."createdAt",
  sc."updatedAt"
FROM "SavingsContribution" sc
JOIN "SavingsGoal" g ON g."id" = sc."savingsGoalId";

-- DropForeignKey
ALTER TABLE "SavingsContribution" DROP CONSTRAINT "SavingsContribution_savingsGoalId_fkey";

-- DropTable
DROP TABLE "SavingsContribution";

-- CreateIndex
CREATE INDEX "Transaction_savingsGoalId_date_idx" ON "Transaction"("savingsGoalId", "date");

-- AddForeignKey
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_savingsGoalId_fkey" FOREIGN KEY ("savingsGoalId") REFERENCES "SavingsGoal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Příjem a výdaj mají vždy kategorii a žádný cíl, vklad a výběr naopak.
-- Prisma CHECK omezení neumí popsat ve schématu, proto je jen tady.
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_type_check" CHECK (
  ("type" IN ('income', 'expense') AND "categoryId" IS NOT NULL AND "savingsGoalId" IS NULL)
  OR
  ("type" IN ('deposit', 'withdrawal') AND "categoryId" IS NULL AND "savingsGoalId" IS NOT NULL)
);
