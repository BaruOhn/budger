import type { Metadata } from "next";

import RecurringClientPage from "@/features/recurring-transactions/components/RecurringClientPage";
import { getRecurringPageData } from "@/features/recurring-transactions/queries";

export const metadata: Metadata = { title: "Pravidelné platby" };

export default async function RecurringPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  const data = await getRecurringPageData(walletId);

  return (
    <div className="flex flex-col gap-6">
      <RecurringClientPage data={data} walletId={walletId} />
    </div>
  );
}
