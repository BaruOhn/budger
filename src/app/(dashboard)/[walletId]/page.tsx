import Link from "next/link";

import { ChevronRight } from "lucide-react";

import Card from "@/components/ui/Card";
import MonthDropdown from "@/components/ui/MonthDropdown";
import PageHeader from "@/components/ui/PageHeader";
import Attribution from "@/components/ui/Attribution";

import { MonthSummary } from "@/features/dashboard/components/MonthSummary";

import { BudgetOverview } from "@/features/dashboard/components/BudgetOverview";

import { SavingsGoalCard } from "@/features/dashboard/components/SavingsGoalCard";

import { TipCard } from "@/features/dashboard/components/TipCard";

import { DashboardInteractivity } from "@/features/dashboard/components/DashboardInteractivity";

import { getDashboardData } from "@/features/dashboard/queries";

import type { DashboardCardId } from "@/features/dashboard/dashboardCards";

import { cn } from "@/lib/utils";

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

  const isVisible = (id: DashboardCardId) => data.visibleCards.includes(id);

  // Skryté karty se nevykreslí a rozložení se podle nich přizpůsobí.
  const leftColumn = [
    data.summary && <MonthSummary key="month-summary" data={data.summary} />,

    isVisible("savings-goal") && (
      <SavingsGoalCard
        key="savings-goal"
        goal={data.savingsGoal}
        walletId={walletId}
      />
    ),
  ].filter(Boolean);

  const rightColumn = [
    isVisible("budget") && (
      <BudgetOverview key="budget" budget={data.budget} walletId={walletId} />
    ),

    data.tip && <TipCard key="tip" tip={data.tip} />,
  ].filter(Boolean);

  const visibleCardElements = [...leftColumn, ...rightColumn];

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

      {leftColumn.length > 0 && rightColumn.length > 0 ? (
        /*
         * Vlevo souhrn měsíce a cíl spoření, vpravo rozpočet
         * i s kategoriemi (bývá nejdelší) a pod ním tip.
         */
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-6">{leftColumn}</div>

          <div className="flex min-w-0 flex-col gap-6">{rightColumn}</div>
        </div>
      ) : (
        /*
         * Jeden ze sloupců je prázdný: zbylé karty se rozloží vedle
         * sebe, samotná karta zabere celou šířku.
         */
        visibleCardElements.length > 0 && (
          <div
            className={cn(
              "grid grid-cols-1 items-start gap-6",
              visibleCardElements.length > 1 && "lg:grid-cols-2",
            )}
          >
            {visibleCardElements}
          </div>
        )
      )}

      {visibleCardElements.length === 0 && (
        <Card className="text-center">
          <p className="font-bold text-foreground">
            Na Přehledu nemáš zobrazené žádné karty
          </p>

          <p className="mt-2 text-sm font-semibold text-foreground-muted">
            Které karty se tu zobrazí, nastavíš v nastavení peněženky.
          </p>

          <Link
            href={`/${walletId}/nastaveni`}
            className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-primary transition-colors hover:text-primary-hover"
          >
            Vybrat karty
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        </Card>
      )}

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
