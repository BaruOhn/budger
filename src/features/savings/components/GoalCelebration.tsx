"use client";

import { useEffect, useRef } from "react";

import { useDialog } from "@/components/modals/DialogProvider";
import { launchConfetti } from "@/components/ui/confetti";

import { markGoalsCelebrated } from "../actions";
import { celebrationMessage } from "../celebration-message";
import type { PendingGoalCelebration } from "../types";

// Do klíče dáme i cílovou částku, aby zvýšený a znovu splněný cíl dostal novou gratulaci.
const celebrationKey = (goal: PendingGoalCelebration) =>
  `${goal.id}:${goal.targetAmount}`;

/**
 * Ukáže gratulaci ke splněným cílům spoření. Je v layoutu peněženky,
 * takže přijde na kterékoli stránce, ať se cíl splnil jakkoli. Víc cílů
 * najednou dostane jednu gratulaci.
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
   * Layout se při přechodu mezi stránkami znovu nenačítá a seznam může
   * být chvíli zastaralý. Ukázané gratulace si proto pamatujeme.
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
    launchConfetti();

    void dialog.alert({ ...celebrationMessage(fresh), confirmLabel: "Paráda" });

    // Cíle označíme hned při zobrazení, aby obnovení stránky gratulaci nezopakovalo.
    void markGoalsCelebrated(
      walletId,
      fresh.map((goal) => goal.id),
    );
  }, [pending, walletId, dialog]);

  return null;
}
