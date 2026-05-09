import React from "react";
import TransactionSummary from "@/features/transactions/components/TransactionSummary";
import TransactionsInteractivity from "@/features/transactions/components/TransactionsInteractivity";
import { getTransactionsPageData } from "@/features/transactions/queries";

export default async function TransactionsPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;
  const data = await getTransactionsPageData(walletId);

  return (
    <div className="relative">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <TransactionSummary data={data.summary} />
        
        {/* Seznam je nyní spravován klientskou komponentou kvůli editaci */}
        <TransactionsInteractivity 
          groups={data.groups}
          formOptions={data.formOptions} 
          walletId={walletId}
        />
      </div>
    </div>
  );
}