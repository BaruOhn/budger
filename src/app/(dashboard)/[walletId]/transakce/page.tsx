import MonthDropdown from "@/components/ui/MonthDropdown";

import TransactionsPageHeader from "@/features/transactions/components/TransactionsPageHeader";
import AddTransactionAction from "@/features/transactions/components/AddTransactionAction";
import TransactionsView from "@/features/transactions/components/TransactionsView";

import { getTransactionsPageData } from "@/features/transactions/queries";

import { resolveHistoryPeriod } from "@/lib/history/period";

type TransactionsSearchParams = Record<string, string | string[] | undefined>;

interface TransactionsPageProps {
  params: Promise<{ walletId: string }>;

  searchParams: Promise<TransactionsSearchParams>;
}

export default async function TransactionsPage({
  params,
  searchParams,
}: TransactionsPageProps) {
  const [routeParams, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);

  const { walletId } = routeParams;

  const period = resolveHistoryPeriod(resolvedSearchParams.month);

  const data = await getTransactionsPageData({ walletId, period });

  return (
    <div className="relative">
      <div className="mx-auto flex w-full max-w-7xl flex-col">
        <TransactionsPageHeader
          walletId={walletId}
          actions={
            <AddTransactionAction
              walletId={walletId}
              formOptions={data.formOptions}
            />
          }
          titleAddon={
            <MonthDropdown
              value={period.key}
              options={period.availableMonths}
              searchParams={resolvedSearchParams}
            />
          }
        />

        <TransactionsView
          groups={data.groups}
          formOptions={data.formOptions}
          walletId={walletId}
        />
      </div>
    </div>
  );
}
