-- AlterTable
ALTER TABLE "User" ADD COLUMN     "lastWalletId" TEXT;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_lastWalletId_fkey" FOREIGN KEY ("lastWalletId") REFERENCES "Wallet"("id") ON DELETE SET NULL ON UPDATE CASCADE;
