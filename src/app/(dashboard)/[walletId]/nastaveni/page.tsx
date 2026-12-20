import DashboardCardsSettings from "@/features/dashboard/components/DashboardCardsSettings";
import DashboardPinSettings from "@/features/dashboard/components/DashboardPinSettings";
import { isDashboardCardId } from "@/features/dashboard/dashboard-cards";
import WalletGeneralSettings from "@/features/wallets/components/WalletGeneralSettings";
import WalletSettingsHeader from "@/features/wallets/components/WalletSettingsHeader";

import { requireWalletAccess } from "@/lib/auth-utils";
import { toNumber } from "@/lib/decimal";
import { resolveHistoryPeriod } from "@/lib/history/period";
import { prisma } from "@/lib/prisma";

/**
 * Záložka Obecné: peněženka (řádek, úprava a smazání v okně) a
 * nastavení Přehledu – připnutý rozpočet a cíl (rozhodnutí 20) a karty
 * (FE-24). Přehled patří k peněžence, proto už
 * nemá vlastní záložku.
 */
export default async function WalletGeneralSettingsPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  // Peněženka i členství se načítají už při ověření přístupu.
  const { wallet, member, role } = await requireWalletAccess(walletId);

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
  const hiddenCards = member.hiddenDashboardCards.filter(isDashboardCardId);

  return (
    <>
      <WalletSettingsHeader walletId={walletId} />

      {/* Klíč: po přepnutí peněženky se oddíly naplní jejími údaji. */}
      <WalletGeneralSettings
        key={wallet.id}
        // Peněženku mění jen vlastník, člen ji vidí pro čtení (NEW-8).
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
          goals={goals}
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
