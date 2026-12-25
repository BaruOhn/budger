import { roundMoneyAmount } from "@/lib/amount";
import { formatCurrency } from "@/lib/formatters";

import type { PendingGoalCelebration } from "./types";

const NEXT_STEPS_ONE =
  "V detailu cíle teď můžeš peníze použít, cíl zvýšit, nebo ho smazat.";

const NEXT_STEPS_MANY =
  "V detailu každého cíle můžeš peníze použít, cíl zvýšit, nebo ho smazat.";

// Vrátí, o kolik je cíl přeplněný, při přesném splnění 0.
function overAmount(goal: PendingGoalCelebration): number {
  return Math.max(0, roundMoneyAmount(goal.savedAmount - goal.targetAmount));
}

/**
 * Vrátí nadpis a text gratulace ke splněným cílům.
 *
 * Uvádíme skutečně naspořenou částku, ne cílovou: vklad mohl cíl
 * přeplnit a to si zaslouží pochvalu navíc. Rodu se v textu vyhýbáme,
 * pohlaví uživatele neznáme.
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
