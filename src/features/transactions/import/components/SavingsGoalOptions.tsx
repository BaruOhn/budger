import type { ImportReviewSavingsGoalOption, TransactionType } from "../types";
import { toSavingsGoalPickerValue } from "../utils/importReview";

interface SavingsGoalOptionsProps {
  goals: ImportReviewSavingsGoalOption[];
  direction: TransactionType;
}

/**
 * Skupina „Spoření“ v seznamu kategorií. Odchozí platba se do cíle
 * zařadí jako vklad, příchozí jako výběr – popisek to říká předem.
 */
export function SavingsGoalOptions({
  goals,
  direction,
}: SavingsGoalOptionsProps) {
  if (goals.length === 0) {
    return null;
  }

  const prefix = direction === "expense" ? "Vklad do" : "Výběr z";

  return (
    <optgroup label="Spoření">
      {goals.map((goal) => (
        <option key={goal.value} value={toSavingsGoalPickerValue(goal.value)}>
          {prefix}: {goal.label}
        </option>
      ))}
    </optgroup>
  );
}
