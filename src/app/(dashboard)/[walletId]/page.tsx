import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, LayoutGrid } from "lucide-react";

import EmptyState from "@/components/ui/EmptyState";
import { FOCUS_RING } from "@/components/ui/focus-ring";
import MonthDropdown from "@/components/ui/MonthDropdown";
import PageHeader from "@/components/ui/PageHeader";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import { TEXT } from "@/components/ui/typography";
import BudgetOverview from "@/features/dashboard/components/BudgetOverview";
import DashboardCardPair from "@/features/dashboard/components/DashboardCardPair";
import DashboardMasonry, {
  type DashboardMasonryItem,
} from "@/features/dashboard/components/DashboardMasonry";
import ExpenseCategoriesCard from "@/features/dashboard/components/ExpenseCategoriesCard";
import FirstSteps from "@/features/dashboard/components/FirstSteps";
import IncomeExpenseTrendCard from "@/features/dashboard/components/IncomeExpenseTrendCard";
import MonthSummary from "@/features/dashboard/components/MonthSummary";
import SavingsGoalCard from "@/features/dashboard/components/SavingsGoalCard";
import TipCard from "@/features/dashboard/components/TipCard";
import UpcomingPaymentsCard from "@/features/dashboard/components/UpcomingPaymentsCard";
import WalletNewsCard from "@/features/dashboard/components/WalletNewsCard";
import type { DashboardCardId } from "@/features/dashboard/dashboard-cards";
import { CARD_GAP, CARD_HEIGHT } from "@/features/dashboard/dashboard-layout";
import { getDashboardData } from "@/features/dashboard/queries";
import { getWalletNews } from "@/features/dashboard/wallet-news-queries";
import AddTransactionAction from "@/features/transactions/components/AddTransactionAction";
import {
  HISTORY_MONTH_QUERY_PARAM,
  resolveHistoryPeriod,
} from "@/lib/month-period";
import type { SearchParams } from "@/lib/search-params";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Přehled" };

/** Vykreslí Přehled peněženky: karty vybraného měsíce v mozaice. */
export default async function DashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ walletId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ walletId }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const period = resolveHistoryPeriod(
    resolvedSearchParams[HISTORY_MONTH_QUERY_PARAM],
  );
  const [data, news] = await Promise.all([
    getDashboardData({ walletId, period }),
    getWalletNews(walletId),
  ]);
  const isVisible = (id: DashboardCardId) => data.visibleCards.includes(id);

  /*
   * Dokud jsou vidět První kroky, prázdné karty (bilance 0 Kč, prázdný
   * graf…) skryjeme, aby Přehled nové peněženky nebyl plný „zatím nic“.
   * Tip ukážeme až potom, jeho rady by kroky jen opakovaly.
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
  const showsTrend = data.trend !== null && !(hideEmpty && isEmptyTrend);

  // Bilance a graf stojí nahoře vedle sebe a tip pod nimi přes dva sloupce.
  const hasTopRow = Boolean(summaryCard) && showsTrend;
  const trendCard = data.trend && showsTrend && (
    <IncomeExpenseTrendCard
      isPaired={hasTopRow}
      walletId={walletId}
      months={data.trend}
      selectedMonth={period.key}
      searchParams={resolvedSearchParams}
    />
  );

  // Karty řadíme podle důležitosti, do sloupců je rozloží `DashboardMasonry`.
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

  const dailyTip = hideEmpty ? undefined : data.tips?.items[0];
  const addTip = (wide: boolean) => {
    if (data.tips && dailyTip) {
      addCard(
        <TipCard tips={data.tips} walletId={walletId} />,
        "tip",
        CARD_HEIGHT.tip(dailyTip.text.length, dailyTip.action !== null),
        wide,
      );
    }
  };

  const summaryHeight = CARD_HEIGHT.monthSummary(
    (data.summary?.savingsTotal ?? 0) > 0,
  );

  if (hasTopRow) {
    cards.push({
      key: "top-row",
      card: (
        <DashboardCardPair>
          {summaryCard}
          {trendCard}
        </DashboardCardPair>
      ),

      // Výšku dvojice vedle sebe určuje Bilance, graf se jí přizpůsobí.
      estimatedHeight: summaryHeight,
      estimatedStackedHeight: summaryHeight + CARD_GAP + CARD_HEIGHT.trend,
      wide: true,
    });
    addTip(true);
  } else {
    addCard(summaryCard, "month-summary", summaryHeight);
    addCard(trendCard, "trend", CARD_HEIGHT.trend);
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

  // Vedle samotné Bilance nebo grafu by široký tip nechal díru.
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

  const upcoming = data.upcomingPayments;

  if (upcoming && !(hideEmpty && upcoming.totalCount === 0)) {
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
       * Karty Přehledu mají okraj i vpravo. Počet sloupců řídí šířka obsahu, kterou mění
       * i postranní panel, proto kontejner. Kontejnerem není celá stránka,
       * uvnitř by plovoucí „+“ (`fixed`) nebyl připnutý k obrazovce.
       * `data-wide-content` dovolí Přehledu být na velkém monitoru širší,
       * aby tři sloupce karet nebyly úzké.
       */}
      <div
        data-wide-content
        className={cn("@container/dashboard", PAGE_GUTTER_RIGHT)}
      >
        {/*
         * Novinky jsou po návratu první informace, proto stojí nad kartami.
         * Skrýt je nejde, ukážou se jen, když ostatní něco změnili. Nové
         * novinky kartu díky klíči znovu zobrazí.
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
                "focus-visible:rounded-small",
                FOCUS_RING.button,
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
