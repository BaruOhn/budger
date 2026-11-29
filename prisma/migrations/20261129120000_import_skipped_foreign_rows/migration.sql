-- AlterTable
ALTER TABLE "TransactionImport" ADD COLUMN     "skippedForeignRows" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "skippedCurrencies" TEXT[] DEFAULT ARRAY[]::TEXT[];
