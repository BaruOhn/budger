import { requireWalletAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import {
  isWalletShared,
  RECORD_AUTHOR_SELECT,
  toRecordAuthor,
} from "@/lib/record-author";

import type { WalletNews, WalletNewsChange } from "./types";
import {
  describeMemberNews,
  summarizeWalletNews,
  type NewsChange,
  type NewsRecord,
} from "./wallet-news";
import {
  budgetToNews,
  goalToNews,
  recurringPlanToNews,
  transactionToNews,
} from "./wallet-news-records";

// Po delší nepřítomnosti by karta bez limitu byla obří.
const MAX_CHANGES_PER_MEMBER = 10;

const CHANGE_SELECT = {
  createdById: true,
  createdAt: true,
  lastEditedById: true,
  lastEditedAt: true,
} as const;

function toClientChange({ at, ...change }: NewsChange): WalletNewsChange {
  void at;

  return change;
}

// Záznam vznikl od poslední návštěvy, nebo ho někdo od té doby upravil.
function changedSince(since: Date) {
  return {
    OR: [{ createdAt: { gt: since } }, { lastEditedAt: { gt: since } }],
  };
}

/**
 * Vrátí, co ostatní členové přidali a upravili od poslední návštěvy
 * (`seenUntil`, jinak od připojení k peněžence).
 *
 * @returns `null` v nesdílené peněžence a když žádné novinky nejsou.
 */
export async function getWalletNews(
  walletId: string,
): Promise<WalletNews | null> {
  const { userId, member } = await requireWalletAccess(walletId);

  if (!(await isWalletShared(walletId))) {
    return null;
  }

  const loadedAt = new Date();
  const since = member.seenUntil ?? member.joinedAt;
  const changed = changedSince(since);

  const [transactions, budgets, goals, plans] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        walletId,
        OR: [
          /*
           * Transakci z pravidelného plánu nikdo nepřidal, vznikla sama.
           * Její úpravu ale započítáme.
           */
          { createdAt: { gt: since }, recurringOccurrence: { is: null } },
          { lastEditedAt: { gt: since } },
        ],
      },
      select: {
        ...CHANGE_SELECT,
        id: true,
        type: true,
        amount: true,
        date: true,
        note: true,
        category: { select: { name: true, icon: true, color: true } },
        savingsGoal: { select: { name: true, deletedAt: true } },
        recurringOccurrence: { select: { id: true } },
      },
    }),
    prisma.budget.findMany({
      where: { walletId, ...changed },
      select: { ...CHANGE_SELECT, id: true, name: true, totalAmount: true },
    }),
    prisma.savingsGoal.findMany({
      where: { walletId, deletedAt: null, ...changed },
      select: {
        ...CHANGE_SELECT,
        id: true,
        name: true,
        icon: true,
        color: true,
        targetAmount: true,
      },
    }),
    prisma.recurringTransaction.findMany({
      where: { walletId, ...changed },
      select: {
        ...CHANGE_SELECT,
        id: true,
        name: true,
        type: true,
        amount: true,
        frequency: true,
        category: { select: { icon: true, color: true } },
        savingsGoal: { select: { name: true, icon: true, color: true } },
      },
    }),
  ]);

  const records: NewsRecord[] = [
    ...transactions.map((row) => transactionToNews(walletId, row)),
    ...budgets.map((row) => budgetToNews(walletId, row)),
    ...goals.map((row) => goalToNews(walletId, row)),
    ...plans.map((row) => recurringPlanToNews(walletId, row)),
  ];

  const news = summarizeWalletNews(records, userId, since);

  if (news.length === 0) {
    return null;
  }

  // Načteme i bývalé členy, jejich záznamy v peněžence zůstávají.
  const users = await prisma.user.findMany({
    where: { id: { in: news.map((item) => item.userId) } },
    select: RECORD_AUTHOR_SELECT.select,
  });
  const usersById = new Map(users.map((user) => [user.id, user]));

  return {
    loadedAt: loadedAt.toISOString(),
    members: news.flatMap((item) => {
      const author = toRecordAuthor(usersById.get(item.userId) ?? null, true);

      if (!author) {
        return [];
      }

      return [
        {
          userId: item.userId,
          author,
          text: describeMemberNews(item),
          changes: item.changes
            .slice(0, MAX_CHANGES_PER_MEMBER)
            .map(toClientChange),
          moreCount: Math.max(0, item.changes.length - MAX_CHANGES_PER_MEMBER),
        },
      ];
    }),
  };
}
