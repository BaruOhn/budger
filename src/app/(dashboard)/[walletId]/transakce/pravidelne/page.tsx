import TransactionsPageHeader from "@/features/transactions/components/TransactionsPageHeader";
import RecurringClientPage from "@/features/recurring-transactions/components/RecurringClientPage";
import { getRecurringPageData } from "@/features/recurring-transactions/queries";

export default async function RecurringPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  const data = await getRecurringPageData(walletId);

  return (
    <div className="flex flex-col gap-6">
      {/* Záložka stránky Transakce (rozhodnutí 16). */}
      <TransactionsPageHeader walletId={walletId} />

      <RecurringClientPage data={data} walletId={walletId} />
    </div>
  );
}
