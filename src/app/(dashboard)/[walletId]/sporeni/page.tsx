import MonthPicker from "@/components/ui/MonthPicker";
import PageHeader from "@/components/ui/PageHeader";

import SavingsClientPage from "@/features/savings/components/SavingsClientPage";

import {
  getSavingsPageData,
} from "@/features/savings/queries";

import {
  HISTORY_MONTH_QUERY_PARAM,
  resolveHistoryPeriod,
} from "@/lib/history/period";

type SavingsSearchParams =
  Record<
    string,
    string | string[] | undefined
  >;

interface SavingsPageProps {
  params: Promise<{
    walletId: string;
  }>;

  searchParams: Promise<
    SavingsSearchParams
  >;
}

export default async function SavingsPage({
  params,
  searchParams,
}: SavingsPageProps) {
  const [
    routeParams,
    resolvedSearchParams,
  ] = await Promise.all([
    params,
    searchParams,
  ]);

  const {
    walletId,
  } = routeParams;

  const period =
    resolveHistoryPeriod(
      resolvedSearchParams[
        HISTORY_MONTH_QUERY_PARAM
      ],
    );

  const savingsData =
    await getSavingsPageData({
      walletId,
      period,
    });

  return (
    <div className="relative flex flex-col gap-6">
      <PageHeader
        label="Spoření"
        title={period.label}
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

      <SavingsClientPage
        data={savingsData}
        walletId={walletId}
        monthKey={period.key}
        monthLabel={
          period.label
        }
      />
    </div>
  );
}