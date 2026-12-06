import Link from "next/link";

import { ChevronRight, LayoutGrid } from "lucide-react";

import EmptyState from "@/components/ui/EmptyState";
import MonthDropdown from "@/components/ui/MonthDropdown";
import PageHeader from "@/components/ui/PageHeader";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";

import { ExpenseCategoriesCard } from "@/features/dashboard/components/ExpenseCategoriesCard";
import { IncomeExpenseTrendCard } from "@/features/dashboard/components/IncomeExpenseTrendCard";
import { MonthSummary } from "@/features/dashboard/components/MonthSummary";

import { BudgetOverview } from "@/features/dashboard/components/BudgetOverview";

import { SavingsGoalCard } from "@/features/dashboard/components/SavingsGoalCard";

import { TipCard } from "@/features/dashboard/components/TipCard";
import { UpcomingPaymentsCard } from "@/features/dashboard/components/UpcomingPaymentsCard";

import AddTransactionAction from "@/features/transactions/components/AddTransactionAction";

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

  /*
   * Nahoře vedle sebe Bilance a graf vývoje, stejně vysoké
   * (rozhodnuto 30. 11. 2026). Skryté karty se nevykreslí
   * a rozložení se podle nich přizpůsobí.
   */
  const topRow = [
    data.summary && (
      <MonthSummary
        key="month-summary"
        data={data.summary}
        walletId={walletId}
        monthKey={period.key}
      />
    ),

    data.trend && (
      <IncomeExpenseTrendCard
        key="trend"
        months={data.trend}
        selectedMonth={period.key}
        availableMonths={period.availableMonths.map((option) => option.value)}
        searchParams={resolvedSearchParams}
      />
    ),
  ].filter(Boolean);

  const leftColumn = [
    data.expenseCategories && (
      <ExpenseCategoriesCard
        key="expense-categories"
        shares={data.expenseCategories}
        walletId={walletId}
        monthKey={period.key}
      />
    ),

    isVisible("savings-goal") && (
      <SavingsGoalCard
        key="savings-goal"
        goal={data.savingsGoal}
        walletId={walletId}
      />
    ),

    // Vlevo pod cílem – vyrovná sloupce (rozpočet vpravo bývá dlouhý).
    data.upcomingPayments && (
      <UpcomingPaymentsCard
        key="upcoming-payments"
        upcoming={data.upcomingPayments}
        walletId={walletId}
        today={data.today}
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

  const hasAnyCard = topRow.length > 0 || visibleCardElements.length > 0;

  return (
    <div className="relative flex flex-col pb-12">
      <PageHeader
        title="Přehled"
        rightContent={<AddTransactionAction walletId={walletId} />}
        titleMonth={
          <MonthDropdown
            pageTitle="Přehled"
            preposition="za"
            value={period.key}
            options={period.availableMonths}
            searchParams={resolvedSearchParams}
          />
        }
      />

      {/*
       * Dlaždice Přehledu mají okraj i vpravo (rozhodnuto 30. 11. 2026),
       * na ostatních stránkách sahají seznamy až k pravému okraji.
       */}
      <div className={PAGE_GUTTER_RIGHT}>
        {topRow.length > 0 && (
          <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            {topRow}
          </div>
        )}

        {leftColumn.length > 0 && rightColumn.length > 0 ? (
          /*
           * Vlevo výdaje podle kategorií a cíl spoření, vpravo rozpočet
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

        {!hasAnyCard && (
          <EmptyState
            variant="card"
            edge="full"
            icon={LayoutGrid}
            title="Na Přehledu nemáš zobrazené žádné karty"
            description="Které karty se tu zobrazí, nastavíš v nastavení peněženky."
          >
            <Link
              href={`/${walletId}/nastaveni/prehled`}
              className="inline-flex items-center gap-1 text-sm font-bold text-primary transition-colors hover:text-primary-hover"
            >
              Vybrat karty
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
          </EmptyState>
        )}
      </div>
    </div>
  );
}
