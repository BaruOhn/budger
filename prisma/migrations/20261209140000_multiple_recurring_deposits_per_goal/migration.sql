-- Cíl spoření může mít víc pravidelných vkladů: místo unikátního indexu
-- jen běžný index pro vyhledání vkladů cíle.

-- DropIndex
DROP INDEX "RecurringTransaction_savingsGoalId_key";

-- CreateIndex
CREATE INDEX "RecurringTransaction_savingsGoalId_idx" ON "RecurringTransaction"("savingsGoalId");
