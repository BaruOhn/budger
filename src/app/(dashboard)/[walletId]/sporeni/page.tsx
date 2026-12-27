import type { Metadata } from "next";

import SavingsClientPage from "@/features/savings/components/SavingsClientPage";
import { getSavingsGoals } from "@/features/savings/queries";

export const metadata: Metadata = { title: "Spoření" };

interface SavingsPageProps {
  params: Promise<{ walletId: string }>;
}

// Cíle jsou dlouhodobé, výběr měsíce proto stránce nedáváme.
export default async function SavingsPage({ params }: SavingsPageProps) {
  const { walletId } = await params;
  const { goals, savedThisMonth } = await getSavingsGoals(walletId);

  return (
    <div className="flex w-full flex-col gap-6">
      <SavingsClientPage
        goals={goals}
        savedThisMonth={savedThisMonth}
        walletId={walletId}
      />
    </div>
  );
}
