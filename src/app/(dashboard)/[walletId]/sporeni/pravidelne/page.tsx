import type { Metadata } from "next";

import RecurringDepositsClientPage from "@/features/savings/components/RecurringDepositsClientPage";
import { getRecurringDepositsPageData } from "@/features/recurring-transactions/queries";

export const metadata: Metadata = { title: "Pravidelné vklady" };

export default async function RecurringDepositsPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  const data = await getRecurringDepositsPageData(walletId);

  return (
    <div className="flex flex-col gap-6">
      <RecurringDepositsClientPage data={data} walletId={walletId} />
    </div>
  );
}
