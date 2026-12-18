import type { ReactNode } from "react";

import Link from "next/link";

import { ChevronRight, LayoutGrid } from "lucide-react";

import EmptyState from "@/components/ui/EmptyState";
import MonthDropdown from "@/components/ui/MonthDropdown";
import PageHeader from "@/components/ui/PageHeader";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";

import { ExpenseCategoriesCard } from "@/features/dashboard/components/ExpenseCategoriesCard";
import { FirstSteps } from "@/features/dashboard/components/FirstSteps";
import { IncomeExpenseTrendCard } from "@/features/dashboard/components/IncomeExpenseTrendCard";
import { MonthSummary } from "@/features/dashboard/components/MonthSummary";

import { BudgetOverview } from "@/features/dashboard/components/BudgetOverview";

import { SavingsGoalCard } from "@/features/dashboard/components/SavingsGoalCard";

import { TipCard } from "@/features/dashboard/components/TipCard";
import { UpcomingPaymentsCard } from "@/features/dashboard/components/UpcomingPaymentsCard";
import { WalletNewsCard } from "@/features/dashboard/components/WalletNewsCard";

import AddTransactionAction from "@/features/transactions/components/AddTransactionAction";

import { getDashboardData } from "@/features/dashboard/queries";
import { getWalletNews } from "@/features/dashboard/walletNewsQueries";

import type { DashboardCardId } from "@/features/dashboard/dashboardCards";
import {
  CARD_HEIGHT,
  splitIntoColumns,
  type DashboardLayoutCard,
} from "@/features/dashboard/dashboardLayout";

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

  // Novinky od ostatních členů jen ve sdílené peněžence (NEW-8 S5).
  const [data, news] = await Promise.all([
    getDashboardData({ walletId, period }),
    getWalletNews(walletId),
  ]);

  const isVisible = (id: DashboardCardId) => data.visibleCards.includes(id);

  /*
   * První kroky (UX2-6): dokud jsou vidět, prázdné karty (bilance 0 Kč,
   * prázdný graf, žádný rozpočet…) se nezobrazují – Přehled nové
   * peněženky nebyl plný „zatím nic“. Karty se objeví, jak peněženka
   * dostane data. Tip se ukáže až potom – jeho rady (např. „vytvoř
   * rozpočet“) by kroky jen opakovaly.
   */
  const hideEmpty = data.firstSteps !== null;

  const isEmptySummary =
    data.summary !== null &&
    data.summary.income === 0 &&
    data.summary.expenses === 0 &&
    data.summary.walletBalance === 0 &&
    data.summary.savingsTotal === 0;

  const isEmptyTrend =
    data.trend !== null &&
    data.trend.every((month) => month.income === 0 && month.expenses === 0);

  const summaryCard = data.summary && !(hideEmpty && isEmptySummary) && (
    <MonthSummary
      key="month-summary"
      data={data.summary}
      walletId={walletId}
      monthKey={period.key}
    />
  );

  const trendCard = data.trend && !(hideEmpty && isEmptyTrend) && (
    <IncomeExpenseTrendCard
      key="trend"
      walletId={walletId}
      months={data.trend}
      selectedMonth={period.key}
      searchParams={resolvedSearchParams}
    />
  );

  /*
   * Nahoře vedle sebe Bilance a graf vývoje, stejně vysoké
   * (rozhodnuto 30. 11. 2026) – jen když jsou vidět obě. Zbylá jedna
   * karta se řadí mezi ostatní do sloupců (vedle ní by zůstala díra).
   */
  const hasTopRow = Boolean(summaryCard && trendCard);

  /*
   * Ostatní karty v pořadí důležitosti, s odhadnutou výškou. Do dvou
   * sloupců se rozdělí tak, aby byly sloupce co nejvyrovnanější, ať
   * uživatel skryje kterékoli karty.
   */
  const columnCards: DashboardLayoutCard<ReactNode>[] = [];

  const addCard = (card: ReactNode, height: number) => {
    if (card) {
      columnCards.push({ card, height });
    }
  };

  if (!hasTopRow) {
    addCard(summaryCard, CARD_HEIGHT.monthSummary);
    addCard(trendCard, CARD_HEIGHT.trend);
  }

  if (
    data.expenseCategories &&
    !(hideEmpty && data.expenseCategories.length === 0)
  ) {
    addCard(
      <ExpenseCategoriesCard
        key="expense-categories"
        shares={data.expenseCategories}
        walletId={walletId}
        monthKey={period.key}
      />,
      CARD_HEIGHT.expenseCategories(data.expenseCategories.length),
    );
  }

  if (isVisible("budget") && !(hideEmpty && !data.budget)) {
    addCard(
      <BudgetOverview key="budget" budget={data.budget} walletId={walletId} />,
      data.budget
        ? CARD_HEIGHT.budget(data.budget.categories.length)
        : CARD_HEIGHT.empty,
    );
  }

  if (isVisible("savings-goal") && !(hideEmpty && !data.savingsGoal)) {
    addCard(
      <SavingsGoalCard
        key="savings-goal"
        goal={data.savingsGoal}
        walletId={walletId}
      />,
      data.savingsGoal ? CARD_HEIGHT.savingsGoal : CARD_HEIGHT.empty,
    );
  }

  if (
    data.upcomingPayments &&
    !(hideEmpty && data.upcomingPayments.totalCount === 0)
  ) {
    const upcoming = data.upcomingPayments;

    addCard(
      <UpcomingPaymentsCard
        key="upcoming-payments"
        upcoming={upcoming}
        walletId={walletId}
        today={data.today}
      />,
      upcoming.totalCount === 0
        ? CARD_HEIGHT.empty
        : CARD_HEIGHT.upcoming(
            upcoming.items.length,
            upcoming.totalCount > upcoming.items.length,
          ),
    );
  }

  if (data.tips && !hideEmpty) {
    // Výška podle tipu dne; další tipy ji změní jen o pár řádků.
    const dailyTip = data.tips.items[0];

    if (dailyTip) {
      addCard(
        <TipCard key="tip" tips={data.tips} walletId={walletId} />,
        CARD_HEIGHT.tip(dailyTip.text.length, dailyTip.action !== null),
      );
    }
  }

  const [leftColumn, rightColumn] = splitIntoColumns(columnCards);

  const hasAnyCard =
    hasTopRow || columnCards.length > 0 || data.firstSteps !== null;

  return (
    <div className="relative flex flex-col">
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
       *
       * Obal je kontejner (`@container`, FE-1): dva sloupce karet až od
       * 792 px šířky obsahu, ne okna – s rozbaleným sidebarem na 1024 px
       * by jinak vznikly dva úzké sloupce po 308 px, na tabletu se
       * sbaleným sidebarem naopak jeden přes 640 px. Kontejnerem není
       * celá stránka: uvnitř kontejneru by plovoucí „+“ (`fixed`) nebyl
       * připnutý k obrazovce.
       *
       * 792 px = dvě karty po 384 px + mezera 24 px: v kartě 384 px se
       * hlavička grafu (nadpis a přepínač 6 / 12 měsíců, 332 px + okraje
       * 48 px) vejde do jednoho řádku. V užší šířce se karty raději
       * zalomí pod sebe, než aby přepínač spadl na další řádek.
       */}
      <div className={`@container ${PAGE_GUTTER_RIGHT}`}>
        {/*
         * Novinky ve sdílené peněžence nad ostatními kartami – po návratu
         * jsou to první informace. Nejsou mezi kartami, které jde skrýt:
         * ukážou se jen, když ostatní něco změnili. Klíč: nové novinky
         * kartu znovu zobrazí.
         */}
        {news && (
          <div className="mb-6">
            <WalletNewsCard
              key={news.loadedAt}
              walletId={walletId}
              news={news}
            />
          </div>
        )}

        {/* První kroky nové peněženky nahoře přes celou šířku (UX2-6). */}
        {data.firstSteps && (
          <div className="mb-6">
            <FirstSteps walletId={walletId} state={data.firstSteps} />
          </div>
        )}

        {hasTopRow && (
          <div className="mb-6 grid grid-cols-1 gap-6 @[49.5rem]:grid-cols-2">
            {summaryCard}
            {trendCard}
          </div>
        )}

        {rightColumn.length > 0 ? (
          <div className="grid grid-cols-1 items-start gap-6 @[49.5rem]:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-6">{leftColumn}</div>

            <div className="flex min-w-0 flex-col gap-6">{rightColumn}</div>
          </div>
        ) : (
          // Jediná karta zabere celou šířku.
          leftColumn.length > 0 && (
            <div className="flex flex-col gap-6">{leftColumn}</div>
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
              href={`/${walletId}/nastaveni`}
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
