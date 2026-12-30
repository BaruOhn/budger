import Link from "next/link";
import { ChevronRight, LayoutGrid } from "lucide-react";

import EmptyState from "@/components/ui/EmptyState";
import { FOCUS_RING } from "@/components/ui/focus-ring";
import { TEXT } from "@/components/ui/typography";
import type { MonthKey } from "@/lib/month-period";
import type { SearchParams } from "@/lib/search-params";
import { cn } from "@/lib/utils";

import { CARD_GAP, CARD_HEIGHT } from "../dashboard-layout";
import { getShownDashboardCards } from "../shown-cards";
import type { DashboardData } from "../types";
import BudgetOverview from "./BudgetOverview";
import DashboardCardPair from "./DashboardCardPair";
import DashboardMasonry, {
  type DashboardMasonryItem,
} from "./DashboardMasonry";
import ExpenseCategoriesCard from "./ExpenseCategoriesCard";
import IncomeExpenseTrendCard from "./IncomeExpenseTrendCard";
import MonthSummary from "./MonthSummary";
import SavingsGoalCard from "./SavingsGoalCard";
import TipCard from "./TipCard";
import UpcomingPaymentsCard from "./UpcomingPaymentsCard";

interface DashboardCardsProps {
  walletId: string;
  data: DashboardData;
  monthKey: MonthKey;
  searchParams: SearchParams;
}

/**
 * Vykreslí karty vybraného měsíce v mozaice. Když si uživatel všechny
 * skryl, nabídne místo nich nastavení.
 */
export default function DashboardCards(props: DashboardCardsProps) {
  const shownCards = getShownDashboardCards(props.data);

  if (shownCards.size === 0) {
    return <NoCards walletId={props.walletId} />;
  }

  const items = buildItems(props, shownCards);

  // Nová peněženka může mít jen První kroky, ty stojí nad mozaikou.
  return items.length > 0 ? <DashboardMasonry items={items} /> : null;
}

/*
 * Karty řadíme podle důležitosti, do sloupců je rozloží `DashboardMasonry`.
 * Bilance a graf stojí nahoře vedle sebe a tip pod nimi přes dva sloupce.
 */
function buildItems(
  { walletId, data, monthKey, searchParams }: DashboardCardsProps,
  shownCards: ReturnType<typeof getShownDashboardCards>,
): DashboardMasonryItem[] {
  const hasTopRow = shownCards.has("month-summary") && shownCards.has("trend");
  const dailyTip = data.tips?.items[0];

  const summary = shownCards.has("month-summary") &&
    data.summary && {
      key: "month-summary",
      card: (
        <MonthSummary
          data={data.summary}
          walletId={walletId}
          monthKey={monthKey}
        />
      ),
      estimatedHeight: CARD_HEIGHT.monthSummary(data.summary.savingsTotal > 0),
    };

  const trend = shownCards.has("trend") &&
    data.trend && {
      key: "trend",
      card: (
        <IncomeExpenseTrendCard
          isPaired={hasTopRow}
          walletId={walletId}
          months={data.trend}
          selectedMonth={monthKey}
          searchParams={searchParams}
        />
      ),
      estimatedHeight: CARD_HEIGHT.trend,
    };

  const topRow = summary &&
    trend && {
      key: "top-row",
      card: (
        <DashboardCardPair>
          {summary.card}
          {trend.card}
        </DashboardCardPair>
      ),

      // Výšku dvojice vedle sebe určuje Bilance, graf se jí přizpůsobí.
      estimatedHeight: summary.estimatedHeight,
      estimatedStackedHeight:
        summary.estimatedHeight + CARD_GAP + trend.estimatedHeight,
      wide: true,
    };

  const tip = shownCards.has("tip") &&
    data.tips &&
    dailyTip && {
      key: "tip",
      card: <TipCard tips={data.tips} walletId={walletId} />,
      estimatedHeight: CARD_HEIGHT.tip(
        dailyTip.text.length,
        dailyTip.action !== null,
      ),

      // Vedle samotné Bilance nebo grafu by široký tip nechal díru.
      wide: hasTopRow,
    };

  const expenseCategories = shownCards.has("expense-categories") &&
    data.expenseCategories && {
      key: "expense-categories",
      card: (
        <ExpenseCategoriesCard
          shares={data.expenseCategories}
          walletId={walletId}
          monthKey={monthKey}
        />
      ),
      estimatedHeight: CARD_HEIGHT.expenseCategories(
        data.expenseCategories.length,
      ),
    };

  const budget = shownCards.has("budget") && {
    key: "budget",
    card: <BudgetOverview budget={data.budget} walletId={walletId} />,
    estimatedHeight: data.budget
      ? CARD_HEIGHT.budget(data.budget.categories.length)
      : CARD_HEIGHT.empty,
  };

  const savingsGoal = shownCards.has("savings-goal") && {
    key: "savings-goal",
    card: <SavingsGoalCard goal={data.savingsGoal} walletId={walletId} />,
    estimatedHeight: data.savingsGoal
      ? CARD_HEIGHT.savingsGoal
      : CARD_HEIGHT.empty,
  };

  const upcoming = data.upcomingPayments;
  const upcomingPayments = shownCards.has("upcoming-payments") &&
    upcoming && {
      key: "upcoming-payments",
      card: (
        <UpcomingPaymentsCard
          upcoming={upcoming}
          walletId={walletId}
          today={data.today}
        />
      ),
      estimatedHeight:
        upcoming.totalCount === 0
          ? CARD_HEIGHT.empty
          : CARD_HEIGHT.upcoming(
              upcoming.items.length,
              upcoming.totalCount > upcoming.items.length,
            ),
    };

  return [
    ...(topRow
      ? [topRow, tip, expenseCategories]
      : [summary, trend, expenseCategories, tip]),
    budget,
    savingsGoal,
    upcomingPayments,
  ].filter((item) => !!item);
}

function NoCards({ walletId }: { walletId: string }) {
  return (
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
  );
}
