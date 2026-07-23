import {
  WalletCards,
} from "lucide-react";

import MonthPicker from "@/components/ui/MonthPicker";
import PageHeader from "@/components/ui/PageHeader";
import Attribution from "@/components/ui/Attribution";

import {
  MetricCard,
} from "@/features/dashboard/components/MetricCard";

import {
  InsightCard,
} from "@/features/dashboard/components/InsightCard";

import {
  ProgressCard,
} from "@/features/dashboard/components/ProgressCard";

import {
  CategoryBreakdown,
} from "@/features/dashboard/components/CategoryBreakdown";

import {
  DashboardInteractivity,
} from "@/features/dashboard/components/DashboardInteractivity";

import {
  getDashboardData,
} from "@/features/dashboard/queries";

import {
  HISTORY_MONTH_QUERY_PARAM,
  resolveHistoryPeriod,
} from "@/lib/history/period";

type DashboardSearchParams =
  Record<
    string,
    string | string[] | undefined
  >;

interface HomePageProps {
  params: Promise<{
    walletId: string;
  }>;

  searchParams: Promise<
    DashboardSearchParams
  >;
}

export default async function HomePage({
  params,
  searchParams,
}: HomePageProps) {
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
      resolvedSearchParams[
        HISTORY_MONTH_QUERY_PARAM
      ],
    );

  const data =
    await getDashboardData({
      walletId,
      period,
    });

  const {
    overview,
    income,
    expenses,
    insight,
    budget,
    savings,
    categories,
    formOptions,
  } = data;

  return (
    <div className="relative mr-4 flex flex-col pb-12 md:mr-6 lg:mr-8">
      <PageHeader
        label="Přehled"
        title={
          overview.monthLabel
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

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <main className="flex min-w-0 flex-col gap-6">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <MetricCard
              label={
                overview.monthLabel
              }
              amount={
                overview.forecastAmount
              }
              icon={
                WalletCards
              }
            />

            <MetricCard
              label={income.label}
              amount={income.amount}
              tone="income"
            />

            <MetricCard
              label={
                expenses.label
              }
              amount={
                expenses.amount
              }
              tone="expense"
            />
          </div>

          <InsightCard
            data={insight}
          />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ProgressCard
              data={budget}
            />

            <ProgressCard
              data={savings}
            />
          </div>
        </main>

        <aside className="flex min-w-0 flex-col gap-6">
          <CategoryBreakdown
            items={categories}
          />
        </aside>
      </div>

      <Attribution
        work="Solar Icons"
        creator="480 Design"
        workHref="https://solar-icons.vercel.app/"
        license="CC BY 4.0"
        licenseHref="https://creativecommons.org/licenses/by/4.0/"
        changes="Barvy ikon jsou upraveny podle palety aplikace."
        className="mt-10 px-4"
      />

      <DashboardInteractivity
        walletId={walletId}
        formOptions={
          formOptions
        }
      />
    </div>
  );
}