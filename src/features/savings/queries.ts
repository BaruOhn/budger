import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import { SavingsPageData, SavingsGoal, SavingsContributionGroup, SavingsContributionItem } from "./types";

export async function getSavingsPageData(walletId: string): Promise<SavingsPageData[]> {
  await requireWalletAccess(walletId);

  const goalsDb = await prisma.savingsGoal.findMany({
    where: { walletId },
    orderBy: { createdAt: 'asc' },
    include: {
      contributions: {
        orderBy: { date: 'desc' }
      }
    }
  });

  return goalsDb.map(goalDb => {
    let currentAmount = 0;
    const groupsMap = new Map<string, SavingsContributionGroup>();

    goalDb.contributions.forEach(contribution => {
      currentAmount += contribution.amount;

      // Získání popisku měsíce (např. "Únor 2026")
      const monthLabel = new Intl.DateTimeFormat('cs-CZ', { month: 'long', year: 'numeric' }).format(contribution.date);
      // První písmeno velké
      const capitalizedLabel = monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1);

      if (!groupsMap.has(capitalizedLabel)) {
        groupsMap.set(capitalizedLabel, { id: capitalizedLabel, monthLabel: capitalizedLabel, items: [] });
      }

      const itemDate = new Intl.DateTimeFormat('cs-CZ', { day: 'numeric', month: 'long' }).format(contribution.date);

      groupsMap.get(capitalizedLabel)!.items.push({
        id: contribution.id,
        label: `Vklad (${itemDate})`,
        amount: contribution.amount,
        rawDate: contribution.date.toISOString(),
      });
    });

    return {
      goal: {
        id: goalDb.id,
        name: goalDb.name,
        currentAmount,
        targetAmount: goalDb.targetAmount,
        icon: "piggy-bank",
      },
      groups: Array.from(groupsMap.values()),
    };
  });
}