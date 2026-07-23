import MonthPicker from "@/components/ui/MonthPicker";

import TransactionSummary from "@/features/transactions/components/TransactionSummary";
import TransactionsInteractivity from "@/features/transactions/components/TransactionsInteractivity";
import TransactionsChart from "@/features/transactions/components/TransactionsChart";

import {
  getTransactionsPageData,
} from "@/features/transactions/queries";

import {
  resolveHistoryPeriod,
} from "@/lib/history/period";

type TransactionsSearchParams =
  Record<
    string,
    string | string[] | undefined
  >;

interface TransactionsPageProps {
  params: Promise<{
    walletId: string;
  }>;

  searchParams: Promise<
    TransactionsSearchParams
  >;
}

export default async function TransactionsPage({
  params,
  searchParams,
}: TransactionsPageProps) {
  const [
    routeParams,
    resolvedSearchParams,
  ] = await Promise.all([
    params,
    searchParams,
  ]);

  const { walletId } =
    routeParams;

  const period =
    resolveHistoryPeriod(
      resolvedSearchParams.month,
    );

  const data =
    await getTransactionsPageData({
      walletId,
      period,
    });

  const hasTransactions =
    data.groups.some(
      (group) =>
        group.items.length > 0,
    );

  return (
    <div className="relative">
      <div className="mx-auto flex w-full max-w-7xl flex-col">
        <TransactionSummary
          data={data.summary}
          hasTransactions={
            hasTransactions
          }
          rightContent={
            <MonthPicker
              value={period.key}
              options={
                period.availableMonths
              }
              olderMonthKey={
                period.olderMonthKey
              }
              newerMonthKey={
                period.newerMonthKey
              }
              searchParams={
                resolvedSearchParams
              }
            />
          }
        />

        {hasTransactions && (
          <TransactionsChart
            data={
              data.categoryExpensesThisMonth
            }
          />
        )}

        <TransactionsInteractivity
          groups={data.groups}
          formOptions={
            data.formOptions
          }
          walletId={walletId}
        />
      </div>
    </div>
  );
}