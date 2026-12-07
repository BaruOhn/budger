-- Pravidelný vklad do cíle spoření (SAV-6): plán bez kategorie s cílem.
ALTER TABLE "RecurringTransaction" ADD COLUMN "savingsGoalId" TEXT,
ALTER COLUMN "categoryId" DROP NOT NULL;

-- Jeden cíl má nanejvýš jeden pravidelný vklad.
CREATE UNIQUE INDEX "RecurringTransaction_savingsGoalId_key" ON "RecurringTransaction"("savingsGoalId");

ALTER TABLE "RecurringTransaction" ADD CONSTRAINT "RecurringTransaction_savingsGoalId_fkey" FOREIGN KEY ("savingsGoalId") REFERENCES "SavingsGoal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Prisma CHECK omezení neumí popsat ve schématu, proto je jen tady
-- (stejné pravidlo jako Transaction_type_check u transakcí).
ALTER TABLE "RecurringTransaction" ADD CONSTRAINT "RecurringTransaction_type_check" CHECK (
  ("type" IN ('income', 'expense') AND "categoryId" IS NOT NULL AND "savingsGoalId" IS NULL)
  OR
  ("type" = 'deposit' AND "categoryId" IS NULL AND "savingsGoalId" IS NOT NULL)
);
