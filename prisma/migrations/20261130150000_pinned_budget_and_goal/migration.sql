-- AlterTable
ALTER TABLE "Budget" ADD COLUMN     "pinned" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "SavingsGoal" ADD COLUMN     "pinned" BOOLEAN NOT NULL DEFAULT false;
