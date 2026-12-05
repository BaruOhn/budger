-- Štítky u pravidelné platby; kopírují se do každé vytvořené transakce.
-- CreateTable
CREATE TABLE "_RecurringTransactionToTag" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_RecurringTransactionToTag_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_RecurringTransactionToTag_B_index" ON "_RecurringTransactionToTag"("B");

-- AddForeignKey
ALTER TABLE "_RecurringTransactionToTag" ADD CONSTRAINT "_RecurringTransactionToTag_A_fkey" FOREIGN KEY ("A") REFERENCES "RecurringTransaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_RecurringTransactionToTag" ADD CONSTRAINT "_RecurringTransactionToTag_B_fkey" FOREIGN KEY ("B") REFERENCES "Tag"("id") ON DELETE CASCADE ON UPDATE CASCADE;

