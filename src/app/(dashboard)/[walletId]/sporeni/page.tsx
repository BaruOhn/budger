import MonthDropdown from "@/components/ui/MonthDropdown";

import SavingsClientPage from "@/features/savings/components/SavingsClientPage";

import { getSavingsPageData } from "@/features/savings/queries";

import {
  HISTORY_MONTH_QUERY_PARAM,
  resolveHistoryPeriod,
} from "@/lib/history/period";

type SavingsSearchParams = Record<string, string | string[] | undefined>;

interface SavingsPageProps {
  params: Promise<{ walletId: string }>;

  searchParams: Promise<SavingsSearchParams>;
}

export default async function SavingsPage({
  params,
  searchParams,
}: SavingsPageProps) {
  const [routeParams, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);

  const { walletId } = routeParams;

  const period = resolveHistoryPeriod(
    resolvedSearchParams[HISTORY_MONTH_QUERY_PARAM],
  );

  const savingsData = await getSavingsPageData({ walletId, period });

  return (
    <div className="relative flex flex-col gap-6">
      <SavingsClientPage
        // Nadpis „Spoření“ i tlačítka akcí vykreslí klientská část.
        monthDropdown={
          <MonthDropdown
            value={period.key}
            options={period.availableMonths}
            searchParams={resolvedSearchParams}
          />
        }
        data={savingsData}
        walletId={walletId}
        monthKey={period.key}
        monthLabel={period.label}
      />
    </div>
  );
}
