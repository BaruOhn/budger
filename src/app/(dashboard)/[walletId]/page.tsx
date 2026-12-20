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
import { getWalletNews } from "@/features/dashboard/wallet-news-queries";

import type { DashboardCardId } from "@/features/dashboard/dashboard-cards";
import { CARD_HEIGHT } from "@/features/dashboard/dashboard-layout";
import {
  DashboardMasonry,
  type DashboardMasonryItem,
} from "@/features/dashboard/components/DashboardMasonry";

import {
  HISTORY_MONTH_QUERY_PARAM,
  resolveHistoryPeriod,
} from "@/lib/history/period";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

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
      data={data.summary}
      walletId={walletId}
      monthKey={period.key}
    />
  );

  const trendCard = data.trend && !(hideEmpty && isEmptyTrend) && (
    <IncomeExpenseTrendCard
      walletId={walletId}
      months={data.trend}
      selectedMonth={period.key}
      searchParams={resolvedSearchParams}
    />
  );

  /*
   * Karty v pořadí důležitosti s odhadnutou výškou. Do sloupců je podle
   * šířky obsahu rozloží mozaika (viz `DashboardMasonry`); odhad platí
   * jen do prvního změření v prohlížeči.
   */
  const cards: DashboardMasonryItem[] = [];

  const addCard = (
    card: ReactNode,
    key: string,
    estimatedHeight: number,
    wide = false,
  ) => {
    if (card) {
      cards.push({ key, card, estimatedHeight, wide });
    }
  };

  /*
   * Bilance a graf jsou první, takže stojí nahoře vedle sebe. Když jsou
   * vidět obě, tip leží hned pod nimi přes dva sloupce; jinak by vedle
   * jediné z nich zůstala díra, proto se řadí za výdaje jako běžná karta.
   */
  const hasTopRow = Boolean(summaryCard && trendCard);

  // Tip dne (další tipy z karty nejsou pro odhad výšky důležité).
  const dailyTip = hideEmpty ? undefined : data.tips?.items[0];

  const tipCard = data.tips && dailyTip && (
    <TipCard tips={data.tips} walletId={walletId} />
  );

  const addTip = (wide: boolean) => {
    if (dailyTip) {
      addCard(
        tipCard,
        "tip",
        CARD_HEIGHT.tip(dailyTip.text.length, dailyTip.action !== null),
        wide,
      );
    }
  };

  addCard(summaryCard, "month-summary", CARD_HEIGHT.monthSummary);
  addCard(trendCard, "trend", CARD_HEIGHT.trend);

  if (hasTopRow) {
    addTip(true);
  }

  if (
    data.expenseCategories &&
    !(hideEmpty && data.expenseCategories.length === 0)
  ) {
    addCard(
      <ExpenseCategoriesCard
        shares={data.expenseCategories}
        walletId={walletId}
        monthKey={period.key}
      />,
      "expense-categories",
      CARD_HEIGHT.expenseCategories(data.expenseCategories.length),
    );
  }

  if (!hasTopRow) {
    addTip(false);
  }

  if (isVisible("budget") && !(hideEmpty && !data.budget)) {
    addCard(
      <BudgetOverview budget={data.budget} walletId={walletId} />,
      "budget",
      data.budget
        ? CARD_HEIGHT.budget(data.budget.categories.length)
        : CARD_HEIGHT.empty,
    );
  }

  if (isVisible("savings-goal") && !(hideEmpty && !data.savingsGoal)) {
    addCard(
      <SavingsGoalCard goal={data.savingsGoal} walletId={walletId} />,
      "savings-goal",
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
        upcoming={upcoming}
        walletId={walletId}
        today={data.today}
      />,
      "upcoming-payments",
      upcoming.totalCount === 0
        ? CARD_HEIGHT.empty
        : CARD_HEIGHT.upcoming(
            upcoming.items.length,
            upcoming.totalCount > upcoming.items.length,
          ),
    );
  }

  const hasAnyCard = cards.length > 0 || data.firstSteps !== null;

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
       * Obal je kontejner `dashboard` (FE-1): počet sloupců karet se
       * řídí šířkou obsahu, ne okna (sidebar ji mění). Kontejnerem není
       * celá stránka: uvnitř kontejneru by plovoucí „+“ (`fixed`) nebyl
       * připnutý k obrazovce.
       *
       * `data-wide-content`: na velkém monitoru smí být Přehled širší než
       * ostatní stránky (viz `AppShell`), aby tři sloupce karet nebyly úzké.
       */}
      <div
        data-wide-content
        className={`@container/dashboard ${PAGE_GUTTER_RIGHT}`}
      >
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

        {cards.length > 0 && <DashboardMasonry items={cards} />}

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
              className={cn(
                TEXT.strong,
                "inline-flex items-center gap-1 text-primary transition-colors hover:text-primary-hover",
              )}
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
