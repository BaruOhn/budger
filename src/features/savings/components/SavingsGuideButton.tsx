"use client";

import { useState } from "react";

import GuideButton from "@/features/tips/components/GuideButton";
import { SAVINGS_GUIDE } from "@/features/tips/guides";

import { RESERVE_GOAL_NAME } from "../constants";
import SavingsGoalModal from "./SavingsGoalModal";

/**
 * Vykreslí žárovku průvodce Jak spořit. Na konci průvodce nabídne
 * založit cíl Finanční rezerva, a když ho peněženka už má, obecný
 * nový cíl.
 */
export default function SavingsGuideButton({
  walletId,
  goalNames,
}: {
  walletId: string;
  goalNames: readonly string[];
}) {
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);

  const hasReserveGoal = goalNames.some(
    (name) =>
      name.trim().toLocaleLowerCase("cs") ===
      RESERVE_GOAL_NAME.toLocaleLowerCase("cs"),
  );

  return (
    <>
      <GuideButton
        guide={SAVINGS_GUIDE}
        action={{
          label: hasReserveGoal
            ? "Nový cíl"
            : `Založit cíl ${RESERVE_GOAL_NAME}`,
          onClick: () => setIsGoalModalOpen(true),
        }}
      />

      {isGoalModalOpen && (
        <SavingsGoalModal
          onClose={() => setIsGoalModalOpen(false)}
          walletId={walletId}
          initialValues={
            hasReserveGoal
              ? undefined
              : { name: RESERVE_GOAL_NAME, targetAmount: null }
          }
        />
      )}
    </>
  );
}
