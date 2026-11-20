import React from "react";
import PageHeader from "@/components/ui/PageHeader";
import ImportClientPage from "@/features/transactions/import/components/ImportClientPage";
import { PendingImports } from "@/features/transactions/import/components/PendingImports";
import { getPendingTransactionImports } from "@/features/transactions/import/queries";

export default async function ImportPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  const pendingImports = await getPendingTransactionImports(walletId);

  return (
    <div className="flex flex-col gap-8 pb-12">
      <PageHeader title="Nahrát soubor transakcí" />

      {/* Veškerou interaktivitu předáváme klientské komponentě */}
      <ImportClientPage walletId={walletId} />

      <PendingImports walletId={walletId} imports={pendingImports} />
    </div>
  );
}
