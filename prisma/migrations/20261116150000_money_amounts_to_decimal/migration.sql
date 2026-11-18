-- Částky z double precision (Float) na přesný desetinný typ.
-- PostgreSQL při změně typu zaokrouhlí hodnoty na dvě desetinná místa;
-- aplikace jiné neukládá, takže se data nezmění.

-- AlterTable
ALTER TABLE "Budget" ALTER COLUMN "totalAmount" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "BudgetCategoryLimit" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "RecurringTransaction" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "SavingsContribution" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "SavingsGoal" ALTER COLUMN "targetAmount" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "Transaction" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(12,2);

-- AlterTable
ALTER TABLE "TransactionImportRow" ALTER COLUMN "amount" SET DATA TYPE DECIMAL(12,2);
