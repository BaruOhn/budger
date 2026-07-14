import React from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import BudgetSummaryChart from "@/features/budgets/components/BudgetSummaryChart";
import BudgetCategoryList from "@/features/budgets/components/BudgetCategoryList";

import { Button } from "@/components/ui/Button";
import { getBudgetDetailData } from "@/features/budgets/queries";

export default async function BudgetDetailPage({
  params,
}: {
  params: Promise<{
    walletId: string;
    budgetId: string;
  }>;
}) {
  const { walletId, budgetId } = await params;

  const data = await getBudgetDetailData(
    walletId,
    budgetId,
  );

  if (!data) {
    return (
      <p className="p-8 text-center text-foreground-muted">
        Rozpočet nenalezen.
      </p>
    );
  }

  return (
    <div className="flex w-full max-w-5xl flex-col gap-10 py-6 pl-4">
      <nav>
        <Button
          asChild
          variant="ghost"
          className="-ml-4 w-auto gap-2 hover:text-primary"
        >
          <Link href={`/${walletId}/rozpocty`}>
            <ChevronLeft size={20} />
            Zpět na rozpočty
          </Link>
        </Button>
      </nav>

      <BudgetSummaryChart
        total={data.total}
        spent={data.spent}
      />

      {data.showCategories &&
        data.categories &&
        data.categories.length > 0 && (
          <BudgetCategoryList
            categories={data.categories}
          />
        )}
    </div>
  );
}