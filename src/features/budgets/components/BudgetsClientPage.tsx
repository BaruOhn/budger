"use client";

import {
  useState,
} from "react";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";

import BudgetListItem from "./BudgetListItem";
import BudgetsInteractivity from "./BudgetsInteractivity";

import type {
  MonthKey,
} from "@/lib/history/period";

import type {
  BudgetEditData,
  BudgetsPageData,
} from "../types";

import {
  deleteBudget,
} from "../actions";

interface BudgetsClientPageProps {
  data: BudgetsPageData;
  walletId: string;
  monthKey: MonthKey;
  monthLabel: string;
}

export default function BudgetsClientPage({
  data,
  walletId,
  monthKey,
  monthLabel,
}: BudgetsClientPageProps) {
  const [
    isModalOpen,
    setIsModalOpen,
  ] = useState(false);

  const [
    budgetToEdit,
    setBudgetToEdit,
  ] =
    useState<
      BudgetEditData | null
    >(null);

  const openCreate = () => {
    /*
     * Při vytváření musíme odstranit
     * případný starý editační stav.
     */
    setBudgetToEdit(null);
    setIsModalOpen(true);
  };

  const openEdit = (
    budgetData: BudgetEditData,
  ) => {
    setBudgetToEdit(
      budgetData,
    );

    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setBudgetToEdit(null);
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
          {data.budgets.map(
            (budget) => (
              <BudgetListItem
                key={budget.id}
                budget={budget}
                walletId={
                  walletId
                }
                onEdit={() =>
                  openEdit(
                    budget.editData,
                  )
                }
                onDelete={() =>
                  handleDelete(
                    budget.id,
                  )
                }
              />
            ),
          )}
        </div>
      ) : (
        <div className="mx-auto w-full max-w-7xl">
          <BudgerEmptyState
            title={`Žádné rozpočty pro ${monthLabel}`}
            description="Vytvoř si rozpočet pro vybraný měsíc a začni mít své finance pod kontrolou."
          />
        </div>
      )}

      <BudgetsInteractivity
        categories={
          data.categories
        }
        walletId={walletId}
        monthKey={monthKey}
        monthLabel={
          monthLabel
        }
        isModalOpen={
          isModalOpen
        }
        onCreate={
          openCreate
        }
        onClose={
          closeModal
        }
        budgetToEdit={
          budgetToEdit
        }
      />
    </>
  );
}