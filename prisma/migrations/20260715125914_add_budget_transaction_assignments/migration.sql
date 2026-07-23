-- AlterTable
ALTER TABLE "Budget" ADD COLUMN     "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "BudgetTransactionAssignment" (
    "budgetId" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BudgetTransactionAssignment_pkey" PRIMARY KEY ("budgetId","transactionId")
);

-- CreateIndex
CREATE INDEX "BudgetTransactionAssignment_transactionId_idx" ON "BudgetTransactionAssignment"("transactionId");

-- CreateIndex
CREATE INDEX "Budget_walletId_startDate_endDate_idx" ON "Budget"("walletId", "startDate", "endDate");

-- CreateIndex
CREATE INDEX "Budget_walletId_lastActivityAt_idx" ON "Budget"("walletId", "lastActivityAt");

-- CreateIndex
CREATE INDEX "Transaction_walletId_date_idx" ON "Transaction"("walletId", "date");

-- AddForeignKey
ALTER TABLE "BudgetTransactionAssignment" ADD CONSTRAINT "BudgetTransactionAssignment_budgetId_fkey" FOREIGN KEY ("budgetId") REFERENCES "Budget"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BudgetTransactionAssignment" ADD CONSTRAINT "BudgetTransactionAssignment_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;
