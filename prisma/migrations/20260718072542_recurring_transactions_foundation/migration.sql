/*
  Warnings:

  - Added the required column `anchorDate` to the `RecurringTransaction` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "RecurringTransactionStatus" AS ENUM ('ACTIVE', 'PAUSED', 'ENDED');

-- CreateEnum
CREATE TYPE "RecurringOccurrenceStatus" AS ENUM ('GENERATED', 'SKIPPED');

-- CreateEnum
CREATE TYPE "RecurringGenerationTrigger" AS ENUM ('SCHEDULED', 'LOGIN', 'MANUAL');

-- CreateEnum
CREATE TYPE "RecurringGenerationScope" AS ENUM ('GLOBAL', 'USER');

-- CreateEnum
CREATE TYPE "RecurringGenerationRunStatus" AS ENUM ('RUNNING', 'SUCCESS', 'PARTIAL', 'FAILED');

-- AlterTable
ALTER TABLE "RecurringTransaction" ADD COLUMN     "anchorDate" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "endsAt" TIMESTAMP(3),
ADD COLUMN     "status" "RecurringTransactionStatus" NOT NULL DEFAULT 'ACTIVE';

-- CreateTable
CREATE TABLE "RecurringTransactionOccurrence" (
    "id" TEXT NOT NULL,
    "scheduledDate" TIMESTAMP(3) NOT NULL,
    "status" "RecurringOccurrenceStatus" NOT NULL DEFAULT 'GENERATED',
    "recurringTransactionId" TEXT NOT NULL,
    "transactionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RecurringTransactionOccurrence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RecurringGenerationRun" (
    "id" TEXT NOT NULL,
    "trigger" "RecurringGenerationTrigger" NOT NULL,
    "scope" "RecurringGenerationScope" NOT NULL,
    "status" "RecurringGenerationRunStatus" NOT NULL DEFAULT 'RUNNING',
    "targetDate" TIMESTAMP(3) NOT NULL,
    "processedThrough" TIMESTAMP(3),
    "previousDayCovered" BOOLEAN NOT NULL DEFAULT false,
    "catchUpFrom" TIMESTAMP(3),
    "generatedCount" INTEGER NOT NULL DEFAULT 0,
    "skippedCount" INTEGER NOT NULL DEFAULT 0,
    "failedCount" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "userId" TEXT,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "RecurringGenerationRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RecurringTransactionOccurrence_transactionId_key" ON "RecurringTransactionOccurrence"("transactionId");

-- CreateIndex
CREATE INDEX "RecurringTransactionOccurrence_scheduledDate_status_idx" ON "RecurringTransactionOccurrence"("scheduledDate", "status");

-- CreateIndex
CREATE UNIQUE INDEX "RecurringTransactionOccurrence_recurringTransactionId_sched_key" ON "RecurringTransactionOccurrence"("recurringTransactionId", "scheduledDate");

-- CreateIndex
CREATE INDEX "RecurringGenerationRun_status_startedAt_idx" ON "RecurringGenerationRun"("status", "startedAt");

-- CreateIndex
CREATE INDEX "RecurringGenerationRun_trigger_startedAt_idx" ON "RecurringGenerationRun"("trigger", "startedAt");

-- CreateIndex
CREATE INDEX "RecurringGenerationRun_userId_startedAt_idx" ON "RecurringGenerationRun"("userId", "startedAt");

-- CreateIndex
CREATE INDEX "RecurringTransaction_status_nextDate_idx" ON "RecurringTransaction"("status", "nextDate");

-- CreateIndex
CREATE INDEX "RecurringTransaction_walletId_status_nextDate_idx" ON "RecurringTransaction"("walletId", "status", "nextDate");

-- AddForeignKey
ALTER TABLE "RecurringTransactionOccurrence" ADD CONSTRAINT "RecurringTransactionOccurrence_recurringTransactionId_fkey" FOREIGN KEY ("recurringTransactionId") REFERENCES "RecurringTransaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecurringTransactionOccurrence" ADD CONSTRAINT "RecurringTransactionOccurrence_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecurringGenerationRun" ADD CONSTRAINT "RecurringGenerationRun_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
