import type { CategoryIconId } from "@/features/categories/category-icon-preset";
import {
  getDueOccurrenceSchedule,
  parseRecurrenceFrequency,
} from "@/features/recurring-transactions/recurrence";
import { roundMoneyAmount } from "@/lib/amount";
import { utcDateToDateOnly, type DateOnlyString } from "@/lib/date-only";
import type { TransactionType } from "@/lib/transaction-type";

/*
 * Karta „Nadcházející platby“ na Přehledu (UX2-5): termíny aktivních
 * pravidelných plateb od zítřka na 30 dní dopředu, seřazené podle data.
 * Dnešní a starší termíny už jsou vytvořené transakce, proto se
 * nezapočítávají.
 *
 * Pravidelné vklady do spoření (SAV-6) jsou v seznamu také (peníze
 * z volných odejdou), ale mají vlastní součet – nejsou to výdaje
 * (rozhodnutí 2).
 */

// Typ termínu: příjem, výdaj, nebo vklad do spoření.
export type UpcomingPaymentType = TransactionType | "deposit";

export const UPCOMING_DAYS = 30;

// Na kartě se ukáže jen pár nejbližších, součty jsou za celé období.
export const UPCOMING_VISIBLE_COUNT = 5;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface UpcomingPlan {
  id: string;
  name: string;
  amount: number;
  type: UpcomingPaymentType;
  frequency: string;
  anchorDate: Date;
  nextDate: Date;
  endsAt: Date | null;
  categoryIcon: CategoryIconId;
  categoryColor: string;
}

export interface UpcomingPayment {
  key: string;
  planId: string;
  name: string;
  date: DateOnlyString;
  amount: number;
  type: UpcomingPaymentType;
  icon: CategoryIconId;
  color: string;
}

export interface UpcomingPayments {
  // Nejbližší termíny (nejvýš UPCOMING_VISIBLE_COUNT).
  items: UpcomingPayment[];

  // Počet a součty všech termínů v období.
  totalCount: number;
  expenseTotal: number;
  incomeTotal: number;

  // Vklady do spoření zvlášť – nejsou to výdaje.
  depositTotal: number;
}

/** `today` je půlnoc UTC dnešního dne v časovém pásmu aplikace. */
export function buildUpcomingPayments(
  plans: readonly UpcomingPlan[],
  today: Date,
  days = UPCOMING_DAYS,
): UpcomingPayments {
  const throughDate = new Date(today.getTime() + days * DAY_MS);

  const all: UpcomingPayment[] = [];

  for (const plan of plans) {
    const { dueDates } = getDueOccurrenceSchedule({
      anchorDate: plan.anchorDate,
      nextDate: plan.nextDate,
      frequency: parseRecurrenceFrequency(plan.frequency),
      throughDate,
      endsAt: plan.endsAt,
    });

    for (const date of dueDates) {
      if (date.getTime() <= today.getTime()) {
        continue;
      }

      const dateOnly = utcDateToDateOnly(date);

      all.push({
        key: `${plan.id}-${dateOnly}`,
        planId: plan.id,
        name: plan.name,
        date: dateOnly,
        amount: plan.amount,
        type: plan.type,
        icon: plan.categoryIcon,
        color: plan.categoryColor,
      });
    }
  }

  // Podle data, ve stejný den podle názvu.
  all.sort(
    (a, b) =>
      a.date.localeCompare(b.date) || a.name.localeCompare(b.name, "cs"),
  );

  const sum = (type: UpcomingPaymentType) =>
    roundMoneyAmount(
      all
        .filter((payment) => payment.type === type)
        .reduce((total, payment) => total + payment.amount, 0),
    );

  return {
    items: all.slice(0, UPCOMING_VISIBLE_COUNT),
    totalCount: all.length,
    expenseTotal: sum("expense"),
    incomeTotal: sum("income"),
    depositTotal: sum("deposit"),
  };
}
