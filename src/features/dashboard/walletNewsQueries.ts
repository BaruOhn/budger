import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import {
  isWalletShared,
  RECORD_AUTHOR_SELECT,
  toRecordAuthor,
  type RecordAuthor,
} from "@/lib/recordAuthor";

import {
  describeMemberNews,
  summarizeWalletNews,
  type NewsRecord,
} from "./walletNews";

export interface WalletNews {
  /*
   * Čas načtení novinek. „Zavřít“ posune `seenUntil` právě sem, ne na
   * okamžik kliknutí – co ostatní přidali mezitím, ukáže karta příště.
   */
  loadedAt: string;

  members: { userId: string; author: RecordAuthor; text: string }[];
}

// Změna od poslední návštěvy: nový záznam, nebo úprava od uživatele.
const changedSince = (since: Date) => ({
  OR: [{ createdAt: { gt: since } }, { lastEditedAt: { gt: since } }],
});

const CHANGE_SELECT = {
  createdById: true,
  createdAt: true,
  lastEditedById: true,
  lastEditedAt: true,
} as const;

/**
 * Novinky pro kartu na Přehledu (NEW-8 S5): co ostatní členové přidali
 * a upravili od poslední návštěvy (`seenUntil`, jinak od připojení).
 * Null v nesdílené peněžence a když žádné novinky nejsou.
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
           * Transakce vytvořené pravidelným plánem nikdo „nepřidal“ –
           * vznikly samy (autor je autor plánu). Úpravy se počítají.
           */
          { createdAt: { gt: since }, recurringOccurrence: { is: null } },
          { lastEditedAt: { gt: since } },
        ],
      },
      select: { ...CHANGE_SELECT, type: true },
    }),

    prisma.budget.findMany({
      where: { walletId, ...changed },
      select: CHANGE_SELECT,
    }),

    prisma.savingsGoal.findMany({
      where: { walletId, deletedAt: null, ...changed },
      select: CHANGE_SELECT,
    }),

    prisma.recurringTransaction.findMany({
      where: { walletId, ...changed },
      select: { ...CHANGE_SELECT, savingsGoalId: true },
    }),
  ]);

  const records: NewsRecord[] = [
    ...transactions.map(({ type, ...change }): NewsRecord => ({
      ...change,
      kind: type === "deposit" || type === "withdrawal" ? type : "transaction",
    })),
    ...budgets.map((change) => ({ ...change, kind: "budget" as const })),
    ...goals.map((change) => ({ ...change, kind: "goal" as const })),
    ...plans.map(({ savingsGoalId, ...change }) => ({
      ...change,
      kind: savingsGoalId
        ? ("recurringDeposit" as const)
        : ("recurringPayment" as const),
    })),
  ];

  const news = summarizeWalletNews(records, userId, since);

  if (news.length === 0) {
    return null;
  }

  // Avatary členů s novinkami (i bývalých – záznamy po nich zůstávají).
  const users = await prisma.user.findMany({
    where: { id: { in: news.map((item) => item.userId) } },
    select: { id: true, ...RECORD_AUTHOR_SELECT.select },
  });

  const usersById = new Map(users.map((user) => [user.id, user]));

  return {
    loadedAt: loadedAt.toISOString(),
    members: news.flatMap((item) => {
      const author = toRecordAuthor(usersById.get(item.userId) ?? null, true);

      return author
        ? [{ userId: item.userId, author, text: describeMemberNews(item) }]
        : [];
    }),
  };
}
