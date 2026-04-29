"use client";

import React, { useState, useMemo } from "react";
import PageHeader from "@/components/ui/PageHeader";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import BudgetListItem from "@/features/budgets/components/BudgetListItem";
import { BUDGET_ACTIONS } from "@/features/budgets/constants";
import { formatCurrency } from "@/shared/lib/formatters";
import CreateBudgetModal from "@/features/budgets/components/CreateBudgetModal";
import { budgetsPageData as data } from "@/features/budgets/data";

export default function BudgetPage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Výpočty totalů obalené v useMemo pro čistotu a výkon
  const totals = useMemo(() => {
    return data.budgets.reduce((acc, b) => ({
      total: acc.total + b.totalAmount,
      spent: acc.spent + b.spentAmount,
      remaining: acc.remaining + Math.max(b.totalAmount - b.spentAmount, 0)
    }), { total: 0, spent: 0, remaining: 0 });
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader label="Rozpočty" title="Únor 2026">
        <div className="grid gap-6 sm:grid-cols-3">
          <SummaryBlock label="Celkem" value={totals.total} />
          <SummaryBlock label="Utraceno" value={totals.spent} />
          <SummaryBlock label="Zbývá" value={totals.remaining} highlight />
        </div>
      </PageHeader>

      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 pl-4">
        {data.budgets.map(budget => (
          <BudgetListItem key={budget.id} budget={budget} />
        ))}
      </div>

      <FloatingActionButton
        actions={BUDGET_ACTIONS}
        onAction={(id) => id === "create" && setIsCreateOpen(true)}
      />
      
      <CreateBudgetModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        categories={data.categories}
      />
    </div>
  );
}

function SummaryBlock({ label, value, highlight }: { label: string, value: number, highlight?: boolean }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wider text-foreground-muted">{label}</p>
      <p className={`mt-1 text-2xl font-black ${highlight ? 'text-accent' : 'text-foreground'}`}>
        {formatCurrency(value)}
      </p>
    </div>
  );
}