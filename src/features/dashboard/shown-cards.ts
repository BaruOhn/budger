import type { DashboardCardId } from "./dashboard-cards";
import type { DashboardData } from "./types";

/**
 * Vrátí karty, které se na Přehledu opravdu ukážou.
 *
 * Dokud jsou vidět První kroky, prázdné karty (bilance 0 Kč, prázdný
 * graf…) skryjeme, aby Přehled nové peněženky nebyl plný „zatím nic“.
 * Tip ukážeme až potom, jeho rady by kroky jen opakovaly.
 */
export function getShownDashboardCards(
  data: DashboardData,
): ReadonlySet<DashboardCardId> {
  const hasFirstSteps = data.firstSteps !== null;

  return new Set(
    data.visibleCards.filter((id) => {
      switch (id) {
        case "first-steps":
          return hasFirstSteps;
        case "tip":
          return !hasFirstSteps && Boolean(data.tips?.items.length);
        default:
          return !hasFirstSteps || !isEmptyCard(id, data);
      }
    }),
  );
}

function isEmptyCard(
  id: Exclude<DashboardCardId, "first-steps" | "tip">,
  data: DashboardData,
): boolean {
  switch (id) {
    case "month-summary":
      return (
        !data.summary ||
        (data.summary.income === 0 &&
          data.summary.expenses === 0 &&
          data.summary.walletBalance === 0 &&
          data.summary.savingsTotal === 0)
      );
    case "trend":
      return (
        !data.trend ||
        data.trend.every((month) => month.income === 0 && month.expenses === 0)
      );
    case "expense-categories":
      return !data.expenseCategories?.length;
    case "budget":
      return !data.budget;
    case "savings-goal":
      return !data.savingsGoal;
    case "upcoming-payments":
      return !data.upcomingPayments?.totalCount;
  }
}
