"use client";

import React from "react";
import BudgetSummaryChart from "@/features/budgets/components/BudgetSummaryChart";
import BudgetCategoryList from "@/features/budgets/components/BudgetCategoryList";
import BudgetHistoryList from "@/features/budgets/components/BudgetHistoryList";
import { Button } from "@/components/ui/Button";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";

// IMPORT STATICKÝCH DAT
import { budgetDetailData as data } from "@/features/budgets/data";

export default function BudgetDetailPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 pl-4 py-6">
      <nav>
        <Link href="/rozpocty">
          <Button variant="ghost" className="w-auto gap-2 -ml-4 text-foreground-muted hover:text-accent">
            <ChevronLeft size={20} />
            Zpět na rozpočty
          </Button>
        </Link>
      </nav>

      <BudgetSummaryChart total={data.total} spent={data.spent} />

      {data.showCategories && data.categories && (
        <BudgetCategoryList categories={data.categories} />
      )}

      <BudgetHistoryList history={data.history} />
    </div>
  );
}