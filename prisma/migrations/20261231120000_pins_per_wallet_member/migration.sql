-- Připnutí na Přehled má každý člen peněženky vlastní, dřív bylo společné u rozpočtu a cíle.
ALTER TABLE "WalletMember" ADD COLUMN "pinnedGoalId" TEXT;

ALTER TABLE "WalletMember" ADD CONSTRAINT "WalletMember_pinnedGoalId_fkey" FOREIGN KEY ("pinnedGoalId") REFERENCES "SavingsGoal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "PinnedBudget" (
    "walletId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "monthStart" TIMESTAMP(3) NOT NULL,
    "budgetId" TEXT NOT NULL,

    CONSTRAINT "PinnedBudget_pkey" PRIMARY KEY ("walletId","userId","monthStart")
);

CREATE INDEX "PinnedBudget_budgetId_idx" ON "PinnedBudget"("budgetId");

ALTER TABLE "PinnedBudget" ADD CONSTRAINT "PinnedBudget_walletId_userId_fkey" FOREIGN KEY ("walletId", "userId") REFERENCES "WalletMember"("walletId", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PinnedBudget" ADD CONSTRAINT "PinnedBudget_budgetId_fkey" FOREIGN KEY ("budgetId") REFERENCES "Budget"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Dosavadní společné připnutí dostanou všichni členové, Přehled se tak nikomu nezmění.
UPDATE "WalletMember" AS member
SET "pinnedGoalId" = goal."id"
FROM "SavingsGoal" AS goal
WHERE goal."walletId" = member."walletId"
  AND goal."pinned"
  AND goal."deletedAt" IS NULL;

INSERT INTO "PinnedBudget" ("walletId", "userId", "monthStart", "budgetId")
SELECT member."walletId", member."userId", budget."startDate", budget."id"
FROM "Budget" AS budget
JOIN "WalletMember" AS member ON member."walletId" = budget."walletId"
WHERE budget."pinned"
ON CONFLICT DO NOTHING;

ALTER TABLE "Budget" DROP COLUMN "pinned";

ALTER TABLE "SavingsGoal" DROP COLUMN "pinned";
