// src/app/(dashboard)/[walletId]/import/page.tsx
import React from "react";
import PageHeader from "@/components/ui/PageHeader";
import ImportClientPage from "@/features/transactions/import/components/ImportClientPage";

export default async function ImportPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  return (
    <div className="flex flex-col gap-8 pb-12">
      <PageHeader label="Transakce" title="Nahrát soubor transakcí" />
      
      {/* Veškerou interaktivitu předáváme klientské komponentě */}
      <ImportClientPage walletId={walletId} />
    </div>
  );
}