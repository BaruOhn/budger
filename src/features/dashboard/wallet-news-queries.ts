import { parseCategoryIconId } from "@/features/categories/category-icon-preset";
import { RECURRENCE_FREQUENCY_ADVERBS } from "@/features/recurring-transactions/constants";
import { parseRecurrenceFrequency } from "@/features/recurring-transactions/recurrence";
import {
  parseGoalIconId,
  SAVINGS_MOVEMENT_COLOR,
  SAVINGS_MOVEMENT_ICON,
  savingsMovementSubtitle,
} from "@/features/savings/savings-display";
import { requireWalletAccess } from "@/lib/auth-utils";
import { utcDateToDateOnly } from "@/lib/date-only";
import { toNumber } from "@/lib/decimal";
import { editHref } from "@/lib/edit-link";
import { HISTORY_MONTH_QUERY_PARAM } from "@/lib/month-period";
import { prisma } from "@/lib/prisma";
import {
  isWalletShared,
  RECORD_AUTHOR_SELECT,
  toRecordAuthor,
  type RecordAuthor,
} from "@/lib/record-author";
import {
  addsToWallet,
  isSavingsMovementType,
  parseTransactionKind,
} from "@/lib/transaction-type";

import {
  describeMemberNews,
  summarizeWalletNews,
  type NewsChange,
  type NewsRecord,
} from "./wallet-news";

export interface WalletNews {
  /*
   * „Zavřít“ posune `seenUntil` na čas načtení, ne na okamžik kliknutí.
   * Co ostatní přidali mezitím, tak karta ukáže příště.
   */
  loadedAt: string;
  members: WalletNewsMember[];
}

// Čas změny do prohlížeče neposíláme, pořadí už je dané.
export type WalletNewsChange = Omit<NewsChange, "at">;

export interface WalletNewsMember {
  userId: string;
  author: RecordAuthor;

  // Např. „Přidáno: 3 transakce. Upraveno: 1 rozpočet.“
  text: string;

  // Nejnovější změny s odkazy a kolik dalších se nevešlo.
  changes: WalletNewsChange[];
  moreCount: number;
}

// Po delší nepřítomnosti by karta bez limitu byla obří.
const MAX_CHANGES_PER_MEMBER = 10;

const dayFormatter = new Intl.DateTimeFormat("cs-CZ", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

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

  const base = `/${walletId}`;
  const records: NewsRecord[] = [
    ...transactions.map(
      ({
        id,
        type,
        amount,
        date,
        note,
        category,
        savingsGoal,
        recurringOccurrence,
        ...change
      }): NewsRecord => {
        const kind = parseTransactionKind(type);
        const isMovement = isSavingsMovementType(kind);
        const value = toNumber(amount);

        return {
          ...change,
          // Autor plánu transakci nepřidal, bez autora se počítá jen její úprava.
          createdById: recurringOccurrence ? null : change.createdById,
          kind: isMovement ? kind : "transaction",
          link: {
            key: `transaction-${id}`,
            label: note || category?.name || savingsGoal?.name || "Transakce",
            subtitle: isMovement
              ? savingsMovementSubtitle({
                  type: kind,
                  goalName: savingsGoal?.name ?? "",
                  hasNote: Boolean(note),
                  goalDeleted: Boolean(savingsGoal?.deletedAt),
                })
              : (category?.name ?? ""),
            icon: isMovement
              ? {
                  kind: "category",
                  id: SAVINGS_MOVEMENT_ICON,
                  color: SAVINGS_MOVEMENT_COLOR,
                }
              : {
                  kind: "category",
                  id: parseCategoryIconId(
                    category?.icon ?? "",
                    kind === "income" ? "income" : "expense",
                  ),
                  color: category?.color ?? SAVINGS_MOVEMENT_COLOR,
                },
            amount: {
              value: addsToWallet(kind) ? Math.abs(value) : -Math.abs(value),
              tone: isMovement
                ? "savings"
                : kind === "income"
                  ? "income"
                  : "expense",
            },
            note: dayFormatter.format(date),

            // Odkaz otevře transakci v jejím měsíci rovnou v okně úpravy.
            href: editHref(`${base}/transakce`, id, {
              [HISTORY_MONTH_QUERY_PARAM]: utcDateToDateOnly(date).slice(0, 7),
            }),
          },
        };
      },
    ),
    ...budgets.map(({ id, name, totalAmount, ...change }): NewsRecord => ({
      ...change,
      kind: "budget",
      link: {
        key: `budget-${id}`,
        label: name,
        subtitle: "Rozpočet",
        icon: { kind: "budget" },
        amount: { value: toNumber(totalAmount), tone: "neutral" },
        note: null,
        href: `${base}/rozpocty/${id}`,
      },
    })),
    ...goals.map(
      ({ id, name, icon, color, targetAmount, ...change }): NewsRecord => ({
        ...change,
        kind: "goal",
        link: {
          key: `goal-${id}`,
          label: name,
          subtitle: "Cíl spoření",
          icon: { kind: "category", id: parseGoalIconId(icon), color },
          amount: { value: toNumber(targetAmount), tone: "neutral" },
          note: null,
          href: `${base}/sporeni/${id}`,
        },
      }),
    ),
    ...plans.map(
      ({
        id,
        name,
        type,
        amount,
        frequency,
        category,
        savingsGoal,
        ...change
      }): NewsRecord => {
        const value = toNumber(amount);

        return {
          ...change,
          kind: savingsGoal ? "recurringDeposit" : "recurringPayment",
          link: {
            key: `plan-${id}`,

            // Pravidelný vklad pojmenujeme podle současného názvu cíle.
            label: savingsGoal?.name ?? name,
            subtitle: savingsGoal ? "Pravidelný vklad" : "Pravidelná platba",
            icon: savingsGoal
              ? {
                  kind: "category",
                  id: parseGoalIconId(savingsGoal.icon),
                  color: savingsGoal.color,
                }
              : {
                  kind: "category",
                  id: parseCategoryIconId(
                    category?.icon ?? "",
                    type === "income" ? "income" : "expense",
                  ),
                  color: category?.color ?? SAVINGS_MOVEMENT_COLOR,
                },
            amount: {
              value: type === "income" ? value : -value,
              tone: savingsGoal
                ? "savings"
                : type === "income"
                  ? "income"
                  : "expense",
            },
            note: RECURRENCE_FREQUENCY_ADVERBS[
              parseRecurrenceFrequency(frequency)
            ],
            href: editHref(
              savingsGoal
                ? `${base}/sporeni/pravidelne`
                : `${base}/transakce/pravidelne`,
              id,
            ),
          },
        };
      },
    ),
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
