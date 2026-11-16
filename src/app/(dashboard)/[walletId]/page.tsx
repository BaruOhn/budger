import { Lightbulb } from "lucide-react";

import MonthDropdown from "@/components/ui/MonthDropdown";
import PageHeader from "@/components/ui/PageHeader";
import Attribution from "@/components/ui/Attribution";

import { MonthSummary } from "@/features/dashboard/components/MonthSummary";

import { BudgetOverview } from "@/features/dashboard/components/BudgetOverview";

import { SavingsGoalCard } from "@/features/dashboard/components/SavingsGoalCard";

import { DashboardInteractivity } from "@/features/dashboard/components/DashboardInteractivity";

import { getDashboardData } from "@/features/dashboard/queries";

import {
  HISTORY_MONTH_QUERY_PARAM,
  resolveHistoryPeriod,
} from "@/lib/history/period";

type DashboardSearchParams = Record<string, string | string[] | undefined>;

interface HomePageProps {
  params: Promise<{ walletId: string }>;

  searchParams: Promise<DashboardSearchParams>;
}

export default async function HomePage({
  params,
  searchParams,
}: HomePageProps) {
  const [routeParams, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);

  const { walletId } = routeParams;

  /*
   * Bez parametru ?month= se zobrazí aktuální měsíc,
   * starší měsíc se vybírá v seznamu vedle nadpisu.
   */
  const period = resolveHistoryPeriod(
    resolvedSearchParams[HISTORY_MONTH_QUERY_PARAM],
  );

  const data = await getDashboardData({ walletId, period });

  return (
    <div className="relative mr-4 flex flex-col pb-12 md:mr-6 lg:mr-8">
      <PageHeader
        title={data.monthLabel}
        titleAddon={
          <MonthDropdown
            value={period.key}
            options={period.availableMonths}
            searchParams={resolvedSearchParams}
          />
        }
      />

      {/*
       * Vlevo souhrn měsíce a cíl spoření, vpravo rozpočet
       * i s kategoriemi (bývá nejdelší).
       */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-6">
          <MonthSummary data={data.summary} />

          <SavingsGoalCard goal={data.savingsGoal} walletId={walletId} />
        </div>

        <BudgetOverview budget={data.budget} walletId={walletId} />
      </div>

      <p className="mt-6 flex items-start gap-2 px-1 text-sm font-medium text-foreground-muted">
        <Lightbulb
          size={16}
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-info"
        />
        {data.tip}
      </p>

      {/* <Attribution
        work="Solar Icons"
        creator="480 Design"
        workHref="https://solar-icons.vercel.app/"
        license="CC BY 4.0"
        licenseHref="https://creativecommons.org/licenses/by/4.0/"
        changes="Barvy ikon jsou upraveny podle palety aplikace."
        className="mt-10 px-4"
      /> */}

      <DashboardInteractivity
        walletId={walletId}
        formOptions={data.formOptions}
      />
    </div>
  );
}
