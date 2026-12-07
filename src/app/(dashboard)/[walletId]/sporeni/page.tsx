import SavingsClientPage from "@/features/savings/components/SavingsClientPage";

import { getSavingsGoals } from "@/features/savings/queries";

interface SavingsPageProps {
  params: Promise<{ walletId: string }>;
}

/*
 * Seznam cílů spoření (rozhodnutí 23). Cíle jsou dlouhodobé, proto
 * stránka nemá výběr měsíce.
 */
export default async function SavingsPage({ params }: SavingsPageProps) {
  const { walletId } = await params;

  const { goals, savedThisMonth } = await getSavingsGoals(walletId);

  return (
    // Dole odsazení pod seznamem (layout ho při přetečení nepřidá).
    <div className="flex w-full flex-col gap-6 pb-12">
      <SavingsClientPage
        goals={goals}
        savedThisMonth={savedThisMonth}
        walletId={walletId}
      />
    </div>
  );
}
