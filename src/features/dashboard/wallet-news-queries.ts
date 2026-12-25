import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import {
  isWalletShared,
  RECORD_AUTHOR_SELECT,
  toRecordAuthor,
  type RecordAuthor,
} from "@/lib/record-author";

import {
  describeMemberNews,
  summarizeWalletNews,
  type NewsChange,
  type NewsRecord,
} from "./wallet-news";

import { toNumber } from "@/lib/decimal";
import { utcDateToDateOnly } from "@/lib/date-only";
import { editHref } from "@/lib/edit-link";
import { HISTORY_MONTH_QUERY_PARAM } from "@/lib/month-period";
import {
  addsToWallet,
  isSavingsMovementType,
  parseTransactionKind,
} from "@/lib/transaction-type";

import {
  isCategoryIconId,
  parseCategoryIconId,
} from "@/features/categories/category-icon-preset";
import { parseRecurrenceFrequency } from "@/features/recurring-transactions/recurrence";
import { RECURRENCE_FREQUENCY_ADVERBS } from "@/features/recurring-transactions/constants";
import {
  SAVINGS_MOVEMENT_COLOR,
  SAVINGS_MOVEMENT_ICON,
  savingsMovementSubtitle,
} from "@/features/savings/savings-display";

export interface WalletNews {
  /*
   * Čas načtení novinek. „Zavřít“ posune `seenUntil` právě sem, ne na
   * okamžik kliknutí – co ostatní přidali mezitím, ukáže karta příště.
   */
  loadedAt: string;

  members: WalletNewsMember[];
}

// Položka rozbaleného seznamu (bez času – do prohlížeče jen text a odkaz).
export type WalletNewsChange = Omit<NewsChange, "at">;

export interface WalletNewsMember {
  userId: string;
  author: RecordAuthor;

  // Souhrn („Přidáno: 3 transakce. Upraveno: 1 rozpočet.“).
  text: string;

  // Nejnovější změny s odkazy a kolik dalších se nevešlo.
  changes: WalletNewsChange[];
  moreCount: number;
}

// Do prohlížeče bez času změny (pořadí už je dané).
function toClientChange({ at, ...change }: NewsChange): WalletNewsChange {
  void at;

  return change;
}

// Kolik změn jednoho člena karta ukáže – po delší nepřítomnosti by byla obří.
const MAX_CHANGES_PER_MEMBER = 10;

const dayFormatter = new Intl.DateTimeFormat("cs-CZ", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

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
      select: {
        ...CHANGE_SELECT,
        id: true,
        type: true,
        amount: true,
        date: true,
        note: true,
        category: { select: { name: true, icon: true, color: true } },
        savingsGoal: { select: { name: true } },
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
        savingsGoalId: true,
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
        ...change
      }): NewsRecord => {
        const kind = parseTransactionKind(type);
        const isMovement = isSavingsMovementType(kind);
        const value = toNumber(amount);

        return {
          ...change,
          kind: isMovement ? kind : "transaction",
          link: {
            key: `transaction-${id}`,
            label: note || category?.name || savingsGoal?.name || "Transakce",

            // Podtitulek jako v seznamu transakcí.
            subtitle: isMovement
              ? savingsMovementSubtitle({
                  type: kind,
                  goalName: savingsGoal?.name ?? "",
                  hasNote: Boolean(note),
                  goalDeleted: false,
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

            // Znaménko z pohledu peněženky jako v seznamu transakcí.
            amount: {
              value: addsToWallet(kind) ? Math.abs(value) : -Math.abs(value),
              tone: isMovement
                ? "savings"
                : kind === "income"
                  ? "income"
                  : "expense",
            },
            note: dayFormatter.format(date),

            // Transakce v jejím měsíci a rovnou okno úpravy.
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
          icon: {
            kind: "category",
            id: isCategoryIconId(icon) ? icon : SAVINGS_MOVEMENT_ICON,
            color,
          },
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
        savingsGoalId,
        category,
        savingsGoal,
        ...change
      }): NewsRecord => {
        const value = toNumber(amount);
        const isDeposit = Boolean(savingsGoalId);
        /*
         * Ikona jako v seznamech: u vkladu ikona cíle (jinak spoření),
         * u platby ikona kategorie (neznámá → výchozí ikona typu).
         */
        const icon: NewsRecord["link"]["icon"] = isDeposit
          ? {
              kind: "category",
              id:
                savingsGoal && isCategoryIconId(savingsGoal.icon)
                  ? savingsGoal.icon
                  : SAVINGS_MOVEMENT_ICON,
              color: savingsGoal?.color ?? SAVINGS_MOVEMENT_COLOR,
            }
          : {
              kind: "category",
              id: parseCategoryIconId(
                category?.icon ?? "",
                type === "income" ? "income" : "expense",
              ),
              color: category?.color ?? SAVINGS_MOVEMENT_COLOR,
            };

        return {
          ...change,
          kind: isDeposit ? "recurringDeposit" : "recurringPayment",
          link: {
            key: `plan-${id}`,
            // Pravidelný vklad se jmenuje podle (aktuálního) cíle.
            label: savingsGoal?.name ?? name,
            subtitle: isDeposit ? "Pravidelný vklad" : "Pravidelná platba",
            icon,
            amount: {
              value: type === "income" ? value : -value,
              tone: isDeposit
                ? "savings"
                : type === "income"
                  ? "income"
                  : "expense",
            },
            note: RECURRENCE_FREQUENCY_ADVERBS[
              parseRecurrenceFrequency(frequency)
            ],
            href: editHref(
              isDeposit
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

  // Avatary členů s novinkami (i bývalých – záznamy po nich zůstávají).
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
