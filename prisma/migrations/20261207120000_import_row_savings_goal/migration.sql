-- AlterTable
ALTER TABLE "TransactionImportRow" ADD COLUMN     "savingsGoalId" TEXT;

-- AddForeignKey
ALTER TABLE "TransactionImportRow" ADD CONSTRAINT "TransactionImportRow_savingsGoalId_fkey" FOREIGN KEY ("savingsGoalId") REFERENCES "SavingsGoal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

