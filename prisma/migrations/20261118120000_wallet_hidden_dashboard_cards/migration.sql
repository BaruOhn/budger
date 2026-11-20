-- AlterTable
ALTER TABLE "Wallet" ADD COLUMN     "hiddenDashboardCards" TEXT[] DEFAULT ARRAY[]::TEXT[];
