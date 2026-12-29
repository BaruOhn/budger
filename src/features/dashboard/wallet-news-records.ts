import type { Prisma } from "@prisma/client";

import { RECURRENCE_FREQUENCY_ADVERBS } from "@/features/recurring-transactions/constants";
import { parseRecurrenceFrequency } from "@/features/recurring-transactions/recurrence";
import { parseGoalIconId } from "@/features/savings/savings-display";
import {
  getRecurringPlanDisplay,
  getTransactionDisplay,
} from "@/features/transactions/record-display";
import { formatDayMonth } from "@/lib/date-label";
import { utcDateToDateOnly } from "@/lib/date-only";
import { toNumber } from "@/lib/decimal";
import { editHref } from "@/lib/edit-link";
import { HISTORY_MONTH_QUERY_PARAM } from "@/lib/month-period";
import {
  isSavingsMovementType,
  parseTransactionKind,
  signedForWallet,
  walletAmountTone,
} from "@/lib/transaction-type";

import type { NewsRecord } from "./wallet-news";

// Kdo a kdy záznam přidal a naposledy upravil, mají všechny druhy stejné.
type RecordChange = Pick<
  NewsRecord,
  "createdById" | "createdAt" | "lastEditedById" | "lastEditedAt"
>;

interface TransactionRow extends RecordChange {
  id: string;
  type: string;
  amount: Prisma.Decimal;
  date: Date;
  note: string | null;
  category: { name: string; icon: string; color: string } | null;
  savingsGoal: { name: string; deletedAt: Date | null } | null;

  // Vyplněné u transakce, která vznikla z pravidelného plánu.
  recurringOccurrence: { id: string } | null;
}

interface BudgetRow extends RecordChange {
  id: string;
  name: string;
  totalAmount: Prisma.Decimal;
}

interface GoalRow extends RecordChange {
  id: string;
  name: string;
  icon: string;
  color: string;
  targetAmount: Prisma.Decimal;
}

interface PlanRow extends RecordChange {
  id: string;
  name: string;
  type: string;
  amount: Prisma.Decimal;
  frequency: string;
  category: { icon: string; color: string } | null;
  savingsGoal: { name: string; icon: string; color: string } | null;
}

/**
 * Převede transakci, vklad nebo výběr na novinku. Odkaz otevře transakci
 * v jejím měsíci rovnou v okně úpravy.
 */
export function transactionToNews(
  walletId: string,
  {
    id,
    type,
    amount,
    date,
    note,
    category,
    savingsGoal,
    recurringOccurrence,
    ...change
  }: TransactionRow,
): NewsRecord {
  const kind = parseTransactionKind(type);
  const { title, subtitle, icon, color } = getTransactionDisplay({
    type: kind,
    note,
    category,
    savingsGoal,
  });
  const day = utcDateToDateOnly(date);

  return {
    ...change,
    // Autor plánu transakci nepřidal, bez autora se počítá jen její úprava.
    createdById: recurringOccurrence ? null : change.createdById,
    kind: isSavingsMovementType(kind) ? kind : "transaction",
    link: {
      key: `transaction-${id}`,
      label: title,
      subtitle,
      icon: { kind: "category", id: icon, color },
      amount: {
        value: signedForWallet(kind, toNumber(amount)),
        tone: walletAmountTone(kind),
      },
      note: formatDayMonth(day),
      href: editHref(`/${walletId}/transakce`, id, {
        [HISTORY_MONTH_QUERY_PARAM]: day.slice(0, 7),
      }),
    },
  };
}

/** Převede rozpočet na novinku s odkazem na jeho detail. */
export function budgetToNews(
  walletId: string,
  { id, name, totalAmount, ...change }: BudgetRow,
): NewsRecord {
  return {
    ...change,
    kind: "budget",
    link: {
      key: `budget-${id}`,
      label: name,
      subtitle: "Rozpočet",
      icon: { kind: "budget" },
      amount: { value: toNumber(totalAmount), tone: "neutral" },
      note: null,
      href: `/${walletId}/rozpocty/${id}`,
    },
  };
}

/** Převede cíl spoření na novinku s odkazem na jeho detail. */
export function goalToNews(
  walletId: string,
  { id, name, icon, color, targetAmount, ...change }: GoalRow,
): NewsRecord {
  return {
    ...change,
    kind: "goal",
    link: {
      key: `goal-${id}`,
      label: name,
      subtitle: "Cíl spoření",
      icon: { kind: "category", id: parseGoalIconId(icon), color },
      amount: { value: toNumber(targetAmount), tone: "neutral" },
      note: null,
      href: `/${walletId}/sporeni/${id}`,
    },
  };
}

/**
 * Převede pravidelnou platbu nebo vklad na novinku. Odkaz otevře plán
 * v okně úpravy na stránce, kam patří.
 */
export function recurringPlanToNews(
  walletId: string,
  {
    id,
    name,
    type,
    amount,
    frequency,
    category,
    savingsGoal,
    ...change
  }: PlanRow,
): NewsRecord {
  const kind = parseTransactionKind(type);
  const { title, icon, color } = getRecurringPlanDisplay({
    type,
    name,
    category,
    savingsGoal,
  });

  return {
    ...change,
    kind: savingsGoal ? "recurringDeposit" : "recurringPayment",
    link: {
      key: `plan-${id}`,
      label: title,
      subtitle: savingsGoal ? "Pravidelný vklad" : "Pravidelná platba",
      icon: { kind: "category", id: icon, color },
      amount: {
        value: signedForWallet(kind, toNumber(amount)),
        tone: walletAmountTone(kind),
      },
      note: RECURRENCE_FREQUENCY_ADVERBS[parseRecurrenceFrequency(frequency)],
      href: editHref(
        savingsGoal
          ? `/${walletId}/sporeni/pravidelne`
          : `/${walletId}/transakce/pravidelne`,
        id,
      ),
    },
  };
}
