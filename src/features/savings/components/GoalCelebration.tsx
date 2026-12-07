"use client";

import { useEffect, useRef } from "react";

import { useDialog } from "@/components/modals/DialogProvider";
import { launchConfetti } from "@/components/ui/confetti";
import { markGoalsCelebrated } from "../actions";
import { celebrationMessage } from "../celebration-message";
import type { PendingGoalCelebration } from "../types";

// Klíč gratulace: cíl a jeho cílová částka (zvýšený cíl se slaví znovu).
const celebrationKey = (goal: PendingGoalCelebration) =>
  `${goal.id}:${goal.targetAmount}`;

/**
 * Gratulace ke splněným cílům spoření (SAV-9). Je v layoutu peněženky,
 * takže přijde na kterékoli stránce a po jakékoli změně, která cíl
 * splnila – vkladu v okně, importu, pravidelném vkladu, snížení cíle
 * nebo smazání výběru. Splní-li se víc cílů najednou, gratulace je
 * jedna. Po zobrazení se cíle označí jako oslavené, takže se gratulace
 * neopakuje ani po obnovení stránky.
 */
export default function GoalCelebration({
  walletId,
  pending,
}: {
  walletId: string;
  pending: PendingGoalCelebration[];
}) {
  const dialog = useDialog();

  /*
   * Gratulace už ukázané v tomto okně prohlížeče. Layout se při
   * přechodu mezi stránkami znovu nenačítá, seznam proto může být
   * chvíli zastaralý – podruhé se tatáž gratulace neukáže.
   */
  const shownRef = useRef(new Set<string>());

  useEffect(() => {
    const fresh = pending.filter(
      (goal) => !shownRef.current.has(celebrationKey(goal)),
    );

    if (fresh.length === 0) {
      return;
    }

    fresh.forEach((goal) => shownRef.current.add(celebrationKey(goal)));

    // Konfety jen bez omezených animací v systému (viz launchConfetti).
    launchConfetti();

    void dialog.alert({ ...celebrationMessage(fresh), confirmLabel: "Paráda" });

    // Označení hned při zobrazení: obnovení stránky gratulaci nezopakuje.
    void markGoalsCelebrated(
      walletId,
      fresh.map((goal) => goal.id),
    );
  }, [pending, walletId, dialog]);

  return null;
}
