import { notFound } from "next/navigation";

import BudgetCategoryList from "@/features/budgets/components/BudgetCategoryList";
import BudgetDetailHeader from "@/features/budgets/components/BudgetDetailHeader";
import BudgetPaceCard from "@/features/budgets/components/BudgetPaceCard";
import BudgetTransactionList from "@/features/budgets/components/BudgetTransactionList";

import { getBudgetDetailData } from "@/features/budgets/queries";

interface BudgetDetailPageProps {
  params: Promise<{ walletId: string; budgetId: string }>;
}

export default async function BudgetDetailPage({
  params,
}: BudgetDetailPageProps) {
  const { walletId, budgetId } = await params;

  const data = await getBudgetDetailData(walletId, budgetId);

  if (!data) {
    notFound();
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <BudgetDetailHeader walletId={walletId} data={data} />

      <BudgetPaceCard
        total={data.total}
        spent={data.spent}
        pace={data.pace}
        color={data.editData.color}
      />

      {data.showCategories && data.categories && data.categories.length > 0 && (
        <BudgetCategoryList categories={data.categories} />
      )}

      <BudgetTransactionList
        walletId={walletId}
        budgetId={budgetId}
        transactions={data.transactions}
        excludedTransactions={data.excludedTransactions}
      />
    </div>
  );
}
