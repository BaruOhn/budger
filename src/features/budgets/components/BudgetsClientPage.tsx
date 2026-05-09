"use client";

import { useState } from "react";
import BudgetListItem from "./BudgetListItem";
import BudgetsInteractivity from "./BudgetsInteractivity";
import { Target } from "lucide-react";
import { BudgetsPageData, BudgetEditData } from "../types";
import { deleteBudget } from "../actions";

export default function BudgetsClientPage({ 
  data, 
  walletId 
}: { 
  data: BudgetsPageData; 
  walletId: string;
}) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [budgetToEdit, setBudgetToEdit] = useState<BudgetEditData | null>(null);

  const openEdit = (budgetData: BudgetEditData) => {
    setBudgetToEdit(budgetData);
    setIsModalOpen(true);
  };

  const openCreate = () => {
    setBudgetToEdit(null);
    setIsModalOpen(true);
  };

  const handleDelete = async (budgetId: string) => {
    if (confirm("Opravdu chcete tento rozpočet smazat? Přijdete o historii limitů.")) {
      try {
        await deleteBudget(walletId, budgetId);
      } catch (error) {
        alert("Došlo k chybě při mazání rozpočtu.");
      }
    }
  };

  return (
    <>
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
        {data.budgets.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[40px] border-2 border-dashed border-border/60 bg-surface/30 p-16 text-center mt-4">
            <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-primary text-accent">
              <Target size={40} />
            </div>
            <h2 className="text-2xl font-black text-foreground">Žádné rozpočty</h2>
            <p className="mt-2 max-w-xs font-medium text-foreground-muted">
              Vytvořte si svůj první rozpočet a získejte dokonalou kontrolu nad svými výdaji.
            </p>
          </div>
        ) : (
          data.budgets.map(budget => (
            <BudgetListItem 
              key={budget.id} 
              budget={budget} 
              walletId={walletId}
              onEdit={budget.editData ? () => openEdit(budget.editData!) : undefined}
              onDelete={() => handleDelete(budget.id)}
            />
          ))
        )}
      </div>

      <BudgetsInteractivity 
        categories={data.categories} 
        walletId={walletId}
        isModalOpen={isModalOpen}
        setIsModalOpen={setIsModalOpen}
        budgetToEdit={budgetToEdit}
      />
    </>
  );
}