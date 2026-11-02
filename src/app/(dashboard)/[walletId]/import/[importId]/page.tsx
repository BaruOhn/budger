import { notFound } from "next/navigation";

import PageHeader from "@/components/ui/PageHeader";
import ImportReviewClientPage from "@/features/transactions/import/components/ImportReviewClientPage";
import { getTransactionImportReviewData } from "@/features/transactions/import/queries";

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

  return (
    <div className="flex flex-col gap-8 pb-12">
      <PageHeader label="Transakce" title="Kontrola nahraných transakcí" />

      <ImportReviewClientPage walletId={walletId} data={data} />
    </div>
  );
}
