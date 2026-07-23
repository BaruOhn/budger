// src/app/(dashboard)/[walletId]/pravidelne/page.tsx
import React from "react";
import PageHeader from "@/components/ui/PageHeader";
import RecurringClientPage from "@/features/recurring-transactions/components/RecurringClientPage";
import { getRecurringPageData } from "@/features/recurring-transactions/queries";

export default async function RecurringPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;
  
  // Načtení dat z databáze
  const data = await getRecurringPageData(walletId);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader label="Transakce" title="Pravidelné platby" />

      <RecurringClientPage data={data} walletId={walletId} />
    </div>
  );
}