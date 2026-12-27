import type { Metadata } from "next";

import PageHeader from "@/components/ui/PageHeader";
import ImportClientPage from "@/features/transactions/import/components/ImportClientPage";
import PendingImports from "@/features/transactions/import/components/PendingImports";
import { getPendingTransactionImports } from "@/features/transactions/import/queries";

export const metadata: Metadata = { title: "Nahrát soubor transakcí" };

export default async function ImportPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  const pendingImports = await getPendingTransactionImports(walletId);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Nahrát soubor transakcí" />

      <ImportClientPage walletId={walletId} />

      <PendingImports walletId={walletId} imports={pendingImports} />
    </div>
  );
}
