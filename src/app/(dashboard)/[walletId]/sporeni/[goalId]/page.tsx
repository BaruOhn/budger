import { notFound } from "next/navigation";

import SavingsGoalDetailClient from "@/features/savings/components/SavingsGoalDetailClient";

import { getSavingsGoalDetail } from "@/features/savings/queries";

interface SavingsGoalPageProps {
  params: Promise<{ walletId: string; goalId: string }>;
}

// Detail cíle spoření (rozhodnutí 23).
export default async function SavingsGoalPage({
  params,
}: SavingsGoalPageProps) {
  const { walletId, goalId } = await params;

  const data = await getSavingsGoalDetail(walletId, goalId);

  if (!data) {
    notFound();
  }

  return (
    // Hlavička jako na ostatních stránkách, dole odsazení pod seznamem.
    <div className="flex w-full flex-col gap-10 pb-12">
      <SavingsGoalDetailClient walletId={walletId} data={data} />
    </div>
  );
}
