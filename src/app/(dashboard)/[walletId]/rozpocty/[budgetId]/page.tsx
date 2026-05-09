import React from "react";
import BudgetSummaryChart from "@/features/budgets/components/BudgetSummaryChart";
import BudgetCategoryList from "@/features/budgets/components/BudgetCategoryList";
import BudgetHistoryList from "@/features/budgets/components/BudgetHistoryList";
import { Button } from "@/components/ui/Button";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { getBudgetDetailData } from "@/features/budgets/queries";

export default async function BudgetDetailPage({
  params,
}: {
  params: Promise<{ walletId: string; budgetId: string }>;
}) {
  const { walletId, budgetId } = await params;

  // Načtení detailu z databáze
  const data = await getBudgetDetailData(walletId, budgetId);

  if (!data) {
    return <p className="p-8 text-center text-foreground-muted">Rozpočet nenalezen.</p>;
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 pl-4 py-6">
      <nav>
        <Link href={`/${walletId}/rozpocty`}>
          <Button variant="ghost" className="w-auto gap-2 -ml-4 text-foreground-muted hover:text-accent">
            <ChevronLeft size={20} />
            Zpět na rozpočty
          </Button>
        </Link>
      </nav>

      <BudgetSummaryChart total={data.total} spent={data.spent} />

      {data.showCategories && data.categories && data.categories.length > 0 && (
        <BudgetCategoryList categories={data.categories} />
      )}

      {/* <BudgetHistoryList history={data.history} /> - Prozatím skryto, dokud neimplementujeme logiku historie */}
    </div>
  );
}