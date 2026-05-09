import React from "react";
import PageHeader from "@/components/ui/PageHeader";
import SavingsClientPage from "@/features/savings/components/SavingsClientPage";
import { getSavingsPageData } from "@/features/savings/queries";

export default async function SavingsPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;
  
  // Získáme pole všech cílů uživatele v dané peněžence
  const savingsData = await getSavingsPageData(walletId);

  return (
    <div className="relative flex flex-col gap-6">
      <PageHeader label="Spoření" title="Cíle a vklady" />
      
      <SavingsClientPage data={savingsData} walletId={walletId} />
    </div>
  );
}