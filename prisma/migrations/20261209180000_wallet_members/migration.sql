-- Sdílení peněženek (NEW-8 S2a): místo jednoho majitele (Wallet.userId)
-- tabulka členství s rolí. Dnešní majitelé se stanou vlastníky, data se
-- převedou dřív, než se staré sloupce odstraní.

-- CreateEnum
CREATE TYPE "WalletRole" AS ENUM ('OWNER', 'MEMBER');

-- CreateTable
CREATE TABLE "WalletMember" (
    "walletId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "WalletRole" NOT NULL DEFAULT 'MEMBER',
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "hiddenDashboardCards" TEXT[] DEFAULT ARRAY[]::TEXT[],

    CONSTRAINT "WalletMember_pkey" PRIMARY KEY ("walletId","userId")
);

-- CreateIndex
CREATE INDEX "WalletMember_userId_idx" ON "WalletMember"("userId");

-- Peněženka má právě jednoho vlastníka (Prisma částečný index neumí).
CREATE UNIQUE INDEX "WalletMember_one_owner_key" ON "WalletMember"("walletId")
  WHERE "role" = 'OWNER';

-- AddForeignKey
ALTER TABLE "WalletMember" ADD CONSTRAINT "WalletMember_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "Wallet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WalletMember" ADD CONSTRAINT "WalletMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Dnešní majitelé jsou vlastníci; skryté karty Přehledu si nesou s sebou
-- a „člen od“ je datum vytvoření peněženky.
INSERT INTO "WalletMember" ("walletId", "userId", "role", "joinedAt", "hiddenDashboardCards")
SELECT "id", "userId", 'OWNER', "createdAt", "hiddenDashboardCards"
FROM "Wallet";

-- Konverzace s asistentem dostanou autora: dosud je měl jen majitel.
ALTER TABLE "AssistantConversation" ADD COLUMN "userId" TEXT;

UPDATE "AssistantConversation" AS conversation
SET "userId" = wallet."userId"
FROM "Wallet" AS wallet
WHERE wallet."id" = conversation."walletId";

ALTER TABLE "AssistantConversation" ALTER COLUMN "userId" SET NOT NULL;

-- DropIndex
DROP INDEX "AssistantConversation_walletId_idx";

-- DropIndex
DROP INDEX "AssistantConversation_walletId_updatedAt_idx";

-- CreateIndex
CREATE INDEX "AssistantConversation_userId_idx" ON "AssistantConversation"("userId");

-- CreateIndex
CREATE INDEX "AssistantConversation_walletId_userId_updatedAt_idx" ON "AssistantConversation"("walletId", "userId", "updatedAt");

-- AddForeignKey
ALTER TABLE "AssistantConversation" ADD CONSTRAINT "AssistantConversation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Starý majitel a skryté karty u peněženky už nejsou potřeba.
-- DropForeignKey
ALTER TABLE "Wallet" DROP CONSTRAINT "Wallet_userId_fkey";

-- AlterTable
ALTER TABLE "Wallet" DROP COLUMN "hiddenDashboardCards",
DROP COLUMN "userId";
