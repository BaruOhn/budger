import type { Metadata } from "next";

import DashboardCardsSettings from "@/features/dashboard/components/DashboardCardsSettings";
import DashboardPinSettings from "@/features/dashboard/components/DashboardPinSettings";
import { isDashboardCardId } from "@/features/dashboard/dashboard-cards";
import WalletGeneralSettings from "@/features/wallets/components/WalletGeneralSettings";
import WalletSettingsHeader from "@/features/wallets/components/WalletSettingsHeader";
import { requireWalletAccess } from "@/lib/auth-utils";
import { sortByCzechName } from "@/lib/czech-sort";
import { toNumber } from "@/lib/decimal";
import { resolveHistoryPeriod } from "@/lib/month-period";
import { prisma } from "@/lib/prisma";

export const metadata: Metadata = { title: "Nastavení peněženky" };

/**
 * Vykreslí záložku Obecné: peněženku a nastavení Přehledu (připnutý
 * rozpočet a cíl, viditelné karty).
 */
export default async function WalletGeneralSettingsPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  // Peněženku i členství už načetlo ověření přístupu.
  const { wallet, member, role } = await requireWalletAccess(walletId);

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
      select: { id: true, name: true, pinned: true },
    }),
  ]);

  /*
   * Neznámé ID v databázi (např. po odebrání karty) by server při uložení
   * odmítl, proto formulář dostane jen platná.
   */
  const hiddenCards = member.hiddenDashboardCards.filter(isDashboardCardId);

  return (
    <>
      <WalletSettingsHeader walletId={walletId} />

      {/* Klíč zajistí, že se po přepnutí peněženky oddíly naplní jejími údaji. */}
      <WalletGeneralSettings
        key={wallet.id}
        canEdit={role === "OWNER"}
        wallet={{
          id: wallet.id,
          name: wallet.name,
          color: wallet.color,
          openingBalance: toNumber(wallet.openingBalance),
        }}
      >
        <DashboardPinSettings
          key={`pins-${wallet.id}`}
          walletId={walletId}
          monthLabel={currentMonth.label}
          budgets={budgets}
          goals={sortByCzechName(goals, (goal) => goal.name)}
        />

        <DashboardCardsSettings
          key={`cards-${wallet.id}`}
          walletId={walletId}
          initialHiddenCards={hiddenCards}
        />
      </WalletGeneralSettings>
    </>
  );
}
