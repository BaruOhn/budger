import { roundMoneyAmount } from "@/lib/amount";
import { formatCurrency } from "@/lib/formatters";

import type { PendingGoalCelebration } from "./types";

const NEXT_STEPS_ONE =
  "V detailu cíle teď můžeš peníze použít, cíl zvýšit, nebo ho smazat.";

const NEXT_STEPS_MANY =
  "V detailu každého cíle můžeš peníze použít, cíl zvýšit, nebo ho smazat.";

// O kolik je cíl přeplněný (0, když je naspořeno přesně podle cíle).
function overAmount(goal: PendingGoalCelebration): number {
  return Math.max(0, roundMoneyAmount(goal.savedAmount - goal.targetAmount));
}

/**
 * Text gratulace ke splněným cílům (SAV-9). Uvádí skutečně naspořenou
 * částku, ne cílovou – vklad (např. z importu) mohl cíl přeplnit,
 * a za to si uživatel zaslouží pochvalu navíc. Bez rodu („naspořil/a“),
 * aplikace pohlaví uživatele nezná.
 */
export function celebrationMessage(goals: readonly PendingGoalCelebration[]): {
  title: string;
  description: string;
} {
  if (goals.length === 1) {
    const [goal] = goals;

    const over = overAmount(goal);

    if (over > 0) {
      return {
        title: "Cíl je splněný, a dokonce překonaný!",
        description: `V cíli „${goal.name}“ je naspořeno ${formatCurrency(goal.savedAmount)}, o ${formatCurrency(over)} víc, než byl cíl (${formatCurrency(goal.targetAmount)}). To je výborný výsledek! ${NEXT_STEPS_ONE}`,
      };
    }

    return {
      title: "Cíl je splněný!",
      description: `V cíli „${goal.name}“ je naspořeno ${formatCurrency(goal.savedAmount)}, přesně podle cíle. Skvělá práce! ${NEXT_STEPS_ONE}`,
    };
  }

  const list = goals
    .map(
      (goal) =>
        `„${goal.name}“ (${formatCurrency(goal.savedAmount)} z ${formatCurrency(goal.targetAmount)})`,
    )
    .join(", ");

  const anyOver = goals.some((goal) => overAmount(goal) > 0);

  return {
    title: "Cíle jsou splněné!",
    description: `Splněné cíle: ${list}. ${
      anyOver
        ? "Skvělá práce – některé jsou dokonce překonané!"
        : "Skvělá práce!"
    } ${NEXT_STEPS_MANY}`,
  };
}
