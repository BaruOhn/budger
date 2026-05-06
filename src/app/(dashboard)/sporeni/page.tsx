"use client";

import React, { useState } from "react";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import SavingsContributionList from "@/features/savings/components/SavingsContributionList";
import SavingsSummary from "@/features/savings/components/SavingsSummary";
import { SAVINGS_ACTIONS } from "@/features/savings/constants";
import CreateSavingsGoalModal from "@/features/savings/components/CreateSavingsGoalModal";
import { savingsPageData as data } from "@/features/savings/data";

export default function SavingsPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleFabAction = (actionId: string) => {
    if (actionId === "create-saving-goal") {
      setIsModalOpen(true);
    }
  };

  return (
    <div className="relative flex flex-col gap-6">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <SavingsSummary goal={data.goal} />
        <SavingsContributionList groups={data.groups} />
      </div>

      <FloatingActionButton
        actions={SAVINGS_ACTIONS}
        onAction={handleFabAction}
      />

      <CreateSavingsGoalModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
}