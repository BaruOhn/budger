"use client";

import React from "react";
import FloatingActionButton from "@/components/shared/buttons/FloatingActionButton";
import SavingsContributionList from "@/components/savings/SavingsContributionList";
import SavingsSummary from "@/components/savings/SavingsSummary";
import { savingsFloatingActions } from "@/constants/floatingActions";
import { SavingsPageData } from "@/types/savings";

export default function SavingsPage({
  data,
}: {
  data: SavingsPageData;
}) {
  const handleFabAction = (actionId: string) => {
    if (actionId === "create-saving-goal") {
      // připraveno na další krok – otevření modalu
    }
  };

  return (
    <div className="relative pb-24">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
        <SavingsSummary goal={data.goal} />
        <SavingsContributionList groups={data.groups} />
      </div>

      <FloatingActionButton
        actions={savingsFloatingActions}
        onAction={handleFabAction}
      />
    </div>
  );
}