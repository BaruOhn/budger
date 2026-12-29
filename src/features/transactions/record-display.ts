import {
  parseCategoryIconId,
  type CategoryIconId,
} from "@/features/categories/category-icon-preset";
import {
  parseGoalIconId,
  SAVINGS_MOVEMENT_COLOR,
  SAVINGS_MOVEMENT_ICON,
  savingsMovementSubtitle,
} from "@/features/savings/savings-display";
import { getDefaultColor } from "@/lib/default-colors";
import {
  isSavingsMovementType,
  parseTransactionType,
  type TransactionKind,
  type TransactionType,
} from "@/lib/transaction-type";

interface RecordAppearance {
  icon: CategoryIconId;
  color: string;
}

interface TransactionDisplay extends RecordAppearance {
  title: string;

  // Název kategorie, u spoření popis pohybu („Vklad do spoření“).
  subtitle: string;
}

interface RecurringPlanDisplay extends RecordAppearance {
  title: string;
}

/*
 * Příjem a výdaj mají kategorii vždy (CHECK v databázi), Prisma ji ale
 * typuje jako nepovinnou. Náhradní vzhled proto jen doplňuje typy.
 */
function getCategoryAppearance(
  category: { icon: string; color: string } | null,
  type: TransactionType,
): RecordAppearance {
  return {
    icon: parseCategoryIconId(category?.icon ?? "", type),
    color: category?.color ?? getDefaultColor("slate"),
  };
}

/**
 * Vrátí nadpis, podnadpis, ikonu a barvu transakce v seznamech.
 *
 * Nadpisem je poznámka, bez ní název kategorie nebo cíle. Vklady a výběry
 * mají všechny stejnou ikonu spoření, aby se odlišily od výdajů.
 */
export function getTransactionDisplay({
  type,
  note,
  category,
  savingsGoal,
}: {
  type: TransactionKind;
  note: string | null;
  category: { name: string; icon: string; color: string } | null;
  savingsGoal: { name: string; deletedAt: Date | null } | null;
}): TransactionDisplay {
  if (isSavingsMovementType(type)) {
    const goalName = savingsGoal?.name ?? "";

    return {
      title: note || goalName,
      subtitle: savingsMovementSubtitle({
        type,
        goalName,
        hasNote: Boolean(note),
        goalDeleted: Boolean(savingsGoal?.deletedAt),
      }),
      icon: SAVINGS_MOVEMENT_ICON,
      color: SAVINGS_MOVEMENT_COLOR,
    };
  }

  const categoryName = category?.name ?? "";

  return {
    title: note || categoryName,
    subtitle: categoryName,
    ...getCategoryAppearance(category, type),
  };
}

/**
 * Vrátí název, ikonu a barvu pravidelné platby nebo vkladu.
 *
 * Vklad vypadá jako jeho cíl a jmenuje se podle něj. Název uložený
 * v plánu nepoužijeme, po přejmenování cíle by byl zastaralý.
 */
export function getRecurringPlanDisplay({
  type,
  name,
  category,
  savingsGoal,
}: {
  type: string;
  name: string;
  category: { icon: string; color: string } | null;
  savingsGoal: { name: string; icon: string; color: string } | null;
}): RecurringPlanDisplay {
  if (savingsGoal) {
    return {
      title: savingsGoal.name,
      icon: parseGoalIconId(savingsGoal.icon),
      color: savingsGoal.color,
    };
  }

  return {
    title: name,
    ...getCategoryAppearance(category, parseTransactionType(type)),
  };
}
