-- Pozvánky do peněženky QR kódem (NEW-8 S3): jednorázové, platné 24 hodin,
-- ukládá se jen hash tajného klíče (jako u obnovy hesla).

-- CreateTable
CREATE TABLE "WalletInvite" (
    "id" TEXT NOT NULL,
    "keyHash" TEXT NOT NULL,
    "walletId" TEXT NOT NULL,
    "createdById" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "usedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WalletInvite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WalletInvite_walletId_idx" ON "WalletInvite"("walletId");

-- CreateIndex
CREATE INDEX "WalletInvite_expiresAt_idx" ON "WalletInvite"("expiresAt");

-- AddForeignKey
ALTER TABLE "WalletInvite" ADD CONSTRAINT "WalletInvite_walletId_fkey" FOREIGN KEY ("walletId") REFERENCES "Wallet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WalletInvite" ADD CONSTRAINT "WalletInvite_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WalletInvite" ADD CONSTRAINT "WalletInvite_usedById_fkey" FOREIGN KEY ("usedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

