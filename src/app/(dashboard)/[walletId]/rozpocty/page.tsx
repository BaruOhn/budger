import React from "react";
import PageHeader from "@/components/ui/PageHeader";
import { getBudgetsPageData } from "@/features/budgets/queries";
import BudgetsClientPage from "@/features/budgets/components/BudgetsClientPage";

export default async function BudgetPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;
  const data = await getBudgetsPageData(walletId);
  
  return (
    <div className="flex flex-col gap-6">
      <PageHeader label="Rozpočty" title="Aktuální přehled"></PageHeader>

      <BudgetsClientPage data={data} walletId={walletId} />
    </div>
  );
}