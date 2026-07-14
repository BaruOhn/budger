import TransactionSummary from "@/features/transactions/components/TransactionSummary";
import TransactionsInteractivity from "@/features/transactions/components/TransactionsInteractivity";
import TransactionsChart from "@/features/transactions/components/TransactionsChart";

import { getTransactionsPageData } from "@/features/transactions/queries";

export default async function TransactionsPage({
  params,
}: {
  params: Promise<{
    walletId: string;
  }>;
}) {
  const { walletId } = await params;

  const data =
    await getTransactionsPageData(walletId);

  const hasTransactions = data.groups.some(
    (group) => group.items.length > 0,
  );

  return (
    <div className="relative">
      <div className="mx-auto flex w-full max-w-7xl flex-col">
        <TransactionSummary
          data={data.summary}
          hasTransactions={hasTransactions}
        />

        {hasTransactions && (
          <TransactionsChart
            data={data.categoryExpensesThisMonth}
          />
        )}

        <TransactionsInteractivity
          groups={data.groups}
          formOptions={data.formOptions}
          walletId={walletId}
        />
      </div>
    </div>
  );
}