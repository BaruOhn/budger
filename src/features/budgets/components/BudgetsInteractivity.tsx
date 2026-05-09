"use client";

import FloatingActionButton from "@/components/ui/FloatingActionButton";
import CreateBudgetModal from "./CreateBudgetModal";
import { BUDGET_ACTIONS } from "../constants";
import { BudgetCategoryOption, BudgetEditData } from "../types";

export default function BudgetsInteractivity({
  categories,
  walletId,
  isModalOpen,
  setIsModalOpen,
  budgetToEdit,
}: {
  categories: BudgetCategoryOption[];
  walletId: string;
  isModalOpen: boolean;
  setIsModalOpen: (open: boolean) => void;
  budgetToEdit: BudgetEditData | null;
}) {

  return (
    <>
      <FloatingActionButton
        actions={BUDGET_ACTIONS}
        onAction={(id) => {
           if (id === "create") {
             setIsModalOpen(true);
           }
        }}
      />
      
      <CreateBudgetModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        categories={categories}
        walletId={walletId}
        budgetToEdit={budgetToEdit} 
      />
    </>
  );
}