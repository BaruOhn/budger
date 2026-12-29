import type { Metadata } from "next";
import { notFound } from "next/navigation";

import SavingsGoalDetailClientPage from "@/features/savings/components/SavingsGoalDetailClientPage";
import { getSavingsGoalDetail } from "@/features/savings/queries";

interface SavingsGoalPageProps {
  params: Promise<{ walletId: string; goalId: string }>;
}

export async function generateMetadata({
  params,
}: SavingsGoalPageProps): Promise<Metadata> {
  const { walletId, goalId } = await params;
  const data = await getSavingsGoalDetail(walletId, goalId);

  return { title: data?.goal.name ?? "Záznam nenalezen" };
}

export default async function SavingsGoalPage({
  params,
}: SavingsGoalPageProps) {
  const { walletId, goalId } = await params;
  const data = await getSavingsGoalDetail(walletId, goalId);

  if (!data) {
    notFound();
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <SavingsGoalDetailClientPage walletId={walletId} data={data} />
    </div>
  );
}
