-- DropForeignKey
ALTER TABLE "RecurringGenerationRun" DROP CONSTRAINT "RecurringGenerationRun_userId_fkey";

-- DropTable
DROP TABLE "RecurringGenerationRun";

-- DropEnum
DROP TYPE "RecurringGenerationRunStatus";

-- DropEnum
DROP TYPE "RecurringGenerationScope";

-- DropEnum
DROP TYPE "RecurringGenerationTrigger";

