import DashboardCardsSettings from "@/features/dashboard/components/DashboardCardsSettings";
import DashboardPinSettings from "@/features/dashboard/components/DashboardPinSettings";

import { isDashboardCardId } from "@/features/dashboard/dashboardCards";

import { requireWalletAccess } from "@/lib/auth-utils";
import { resolveHistoryPeriod } from "@/lib/history/period";
import { prisma } from "@/lib/prisma";

/**
 * Záložka Přehled: připnutý rozpočet a cíl spoření (rozhodnutí 20)
 * a které karty se na Přehledu zobrazí (FE-24).
 */
export default async function DashboardSettingsPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  const { wallet } = await requireWalletAccess(walletId);

  // Bez parametru měsíce je to aktuální měsíc.
  const currentMonth = resolveHistoryPeriod(undefined);

  const [budgets, goals] = await Promise.all([
    prisma.budget.findMany({
      where: {
        walletId,
        startDate: currentMonth.start,
        endDate: currentMonth.endExclusive,
      },
      orderBy: { createdAt: "asc" },
      select: { id: true, name: true, pinned: true },
    }),

    prisma.savingsGoal.findMany({
      where: { walletId, deletedAt: null },
      orderBy: { name: "asc" },
      select: { id: true, name: true, pinned: true },
    }),
  ]);

  /*
   * Neznámá ID v databázi (např. po odebrání karty) by server
   * při uložení odmítl, proto formulář dostane jen platná.
   */
  const hiddenCards = wallet.hiddenDashboardCards.filter(isDashboardCardId);

  return (
    <div className="flex flex-col gap-6">
      <DashboardPinSettings
        key={wallet.id}
        walletId={walletId}
        monthLabel={currentMonth.label}
        budgets={budgets}
        goals={goals}
      />

      <DashboardCardsSettings
        key={`cards-${wallet.id}`}
        walletId={walletId}
        initialHiddenCards={hiddenCards}
      />
    </div>
  );
}
