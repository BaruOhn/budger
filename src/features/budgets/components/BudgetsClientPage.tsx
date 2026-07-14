"use client";

import { useState } from "react";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";

import BudgetListItem from "./BudgetListItem";
import BudgetsInteractivity from "./BudgetsInteractivity";

import {
  BudgetEditData,
  BudgetsPageData,
} from "../types";

import { deleteBudget } from "../actions";

export default function BudgetsClientPage({
  data,
  walletId,
}: {
  data: BudgetsPageData;
  walletId: string;
}) {
  const [isModalOpen, setIsModalOpen] =
    useState(false);

  const [budgetToEdit, setBudgetToEdit] =
    useState<BudgetEditData | null>(null);

  const openEdit = (
    budgetData: BudgetEditData,
  ) => {
    setBudgetToEdit(budgetData);
    setIsModalOpen(true);
  };

  const handleDelete = async (
    budgetId: string,
  ) => {
    const confirmed = confirm(
      "Opravdu chcete tento rozpočet smazat? Přijdete o historii limitů.",
    );

    if (!confirmed) {
      return;
    }

    try {
      await deleteBudget(
        walletId,
        budgetId,
      );
    } catch {
      alert(
        "Došlo k chybě při mazání rozpočtu.",
      );
    }
  };

  const hasBudgets =
    data.budgets.length > 0;

  return (
    <>
      {hasBudgets ? (
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
          {data.budgets.map((budget) => (
            <BudgetListItem
              key={budget.id}
              budget={budget}
              walletId={walletId}
              onEdit={
                budget.editData
                  ? () =>
                      openEdit(
                        budget.editData!,
                      )
                  : undefined
              }
              onDelete={() =>
                handleDelete(
                  budget.id,
                )
              }
            />
          ))}
        </div>
      ) : (
        <div className="mx-auto w-full max-w-7xl">
          <BudgerEmptyState
            title="Žádné rozpočty"
            description="Vytvoř si svůj první rozpočet a začni mít své finance pod kontrolou."
          />
        </div>
      )}

      <BudgetsInteractivity
        categories={data.categories}
        walletId={walletId}
        isModalOpen={isModalOpen}
        setIsModalOpen={
          setIsModalOpen
        }
        budgetToEdit={budgetToEdit}
      />
    </>
  );
}