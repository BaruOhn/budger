-- Cílová částka, ke které uživatel už dostal gratulaci (SAV-9).
ALTER TABLE "SavingsGoal" ADD COLUMN "celebratedTarget" DECIMAL(12,2);

-- Cíle splněné už před touto změnou se berou jako oslavené, aby po
-- nasazení nepřišla gratulace ke všem starým splněným cílům najednou.
UPDATE "SavingsGoal" AS g
SET "celebratedTarget" = g."targetAmount"
WHERE g."targetAmount" <= (
  SELECT COALESCE(SUM(CASE WHEN t."type" = 'deposit' THEN t."amount" ELSE -t."amount" END), 0)
  FROM "Transaction" AS t
  WHERE t."savingsGoalId" = g."id"
);
