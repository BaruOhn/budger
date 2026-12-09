"use client";

import FloatingActionButton from "@/components/ui/FloatingActionButton";

import CreateBudgetModal from "./CreateBudgetModal";

import { BUDGET_ACTIONS } from "../constants";

import type { MonthKey } from "@/lib/history/period";

import type { BudgetCategoryOption, BudgetEditData } from "../types";

interface BudgetsInteractivityProps {
  categories: BudgetCategoryOption[];
  walletId: string;
  monthKey: MonthKey;
  monthLabel: string;
  isModalOpen: boolean;
  // Bez něj (starší měsíc, rozhodnutí 33) se plovoucí „+“ nezobrazí.
  onCreate?: () => void;
  onClose: () => void;
  budgetToEdit: BudgetEditData | null;
}

export default function BudgetsInteractivity({
  categories,
  walletId,
  monthKey,
  monthLabel,
  isModalOpen,
  onCreate,
  onClose,
  budgetToEdit,
}: BudgetsInteractivityProps) {
  return (
    <>
      {onCreate && (
        <FloatingActionButton
          actions={BUDGET_ACTIONS}
          onAction={(id) => {
            if (id === "create") {
              onCreate();
            }
          }}
        />
      )}

      {isModalOpen && (
        <CreateBudgetModal
          key={budgetToEdit?.id ?? `new-budget-${monthKey}`}
          isOpen
          onClose={onClose}
          categories={categories}
          walletId={walletId}
          monthKey={monthKey}
          monthLabel={monthLabel}
          budgetToEdit={budgetToEdit}
        />
      )}
    </>
  );
}
