"use client";

import React from "react";
import BudgetList from "@/components/budgets/BudgetList";
import CreateBudgetModal from "@/components/budgets/CreateBudgetModal";
import PageIntro from "@/components/shared/PageHeader";
import FloatingActionButton from "@/components/shared/buttons/FloatingActionButton";
import { budgetFloatingActions } from "@/constants/floatingActions";
import { BudgetsPageData } from "@/types/budgets";
import { formatCurrency } from "@/lib/currency";
import PageHeader from "@/components/shared/PageHeader";

function getBudgetTotals(data: BudgetsPageData) {
  const totalAmount = data.budgets.reduce((sum, item) => sum + item.totalAmount, 0);
  const spentAmount = data.budgets.reduce((sum, item) => sum + item.spentAmount, 0);
  const remainingAmount = Math.max(totalAmount - spentAmount, 0);

  return {
    totalAmount,
    spentAmount,
    remainingAmount,
  };
}

export default function BudgetPage({
  data,
}: {
  data: BudgetsPageData;
}) {
  const [isCreateBudgetOpen, setIsCreateBudgetOpen] = React.useState(false);

  const handleFabAction = (actionId: string) => {
    if (actionId === "create-budget") {
      setIsCreateBudgetOpen(true);
    }
  };

  const totals = getBudgetTotals(data);

  return (
    <div className="relative py-4">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
        <PageHeader label="Rozpočty" title="Vaše rozpočty">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-sm font-bold text-foreground/50">Celkem</p>
              <p className="mt-1 text-xl font-black text-foreground">
                {formatCurrency(totals.totalAmount)}
              </p>
            </div>

            <div>
              <p className="text-sm font-bold text-foreground/50">Utraceno</p>
              <p className="mt-1 text-xl font-black text-foreground">
                {formatCurrency(totals.spentAmount)}
              </p>
            </div>

            <div>
              <p className="text-sm font-bold text-foreground/50">Zbývá</p>
              <p className="mt-1 text-xl font-black text-accent">
                {formatCurrency(totals.remainingAmount)}
              </p>
            </div>
          </div>
        </PageHeader>

        <BudgetList budgets={data.budgets} />
      </div>

      <FloatingActionButton
        actions={budgetFloatingActions}
        onAction={handleFabAction}
      />

      <CreateBudgetModal
        isOpen={isCreateBudgetOpen}
        onClose={() => setIsCreateBudgetOpen(false)}
        categories={data.categories}
      />
    </div>
  );
}