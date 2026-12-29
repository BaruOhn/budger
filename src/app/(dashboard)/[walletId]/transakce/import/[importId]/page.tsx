import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import PageHeader from "@/components/ui/PageHeader";
import ImportReviewClientPage from "@/features/transactions/import/components/ImportReviewClientPage";
import { getTransactionImportReviewData } from "@/features/transactions/import/queries";

export const metadata: Metadata = { title: "Kontrola nahraných transakcí" };

export default async function ImportReviewPage({
  params,
}: {
  params: Promise<{ walletId: string; importId: string }>;
}) {
  const { walletId, importId } = await params;

  const data = await getTransactionImportReviewData(walletId, importId);

  if (!data) {
    notFound();
  }

  /*
   * Potvrzený import už nemá řádky ke kontrole (např. návrat tlačítkem
   * Zpět po potvrzení).
   */
  if (data.importBatch.status !== "pending") {
    redirect(`/${walletId}/transakce`);
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Kontrola nahraných transakcí" />

      <ImportReviewClientPage walletId={walletId} data={data} />
    </div>
  );
}
