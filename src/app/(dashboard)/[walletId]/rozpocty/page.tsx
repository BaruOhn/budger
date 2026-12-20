import MonthDropdown from "@/components/ui/MonthDropdown";

import BudgetsClientPage from "@/features/budgets/components/BudgetsClientPage";

import { getBudgetsPageData } from "@/features/budgets/queries";

import { formatMonthTitle } from "@/lib/history/month-picker";

import {
  HISTORY_MONTH_QUERY_PARAM,
  resolveHistoryPeriod,
} from "@/lib/history/period";

type BudgetSearchParams = Record<string, string | string[] | undefined>;

interface BudgetPageProps {
  params: Promise<{ walletId: string }>;

  searchParams: Promise<BudgetSearchParams>;
}

export default async function BudgetPage({
  params,
  searchParams,
}: BudgetPageProps) {
  const [routeParams, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);

  const { walletId } = routeParams;

  const period = resolveHistoryPeriod(
    resolvedSearchParams[HISTORY_MONTH_QUERY_PARAM],
  );

  const data = await getBudgetsPageData({ walletId, period });

  return (
    // Odsazení pod posledním rozpočtem jako na ostatních stránkách.
    <div className="flex flex-col gap-6">
      <BudgetsClientPage
        // Nadpis „Rozpočty“ i tlačítka akcí vykreslí klientská část.
        monthDropdown={
          <MonthDropdown
            pageTitle="Rozpočty"
            preposition="na"
            value={period.key}
            options={period.availableMonths}
            searchParams={resolvedSearchParams}
          />
        }
        data={data}
        walletId={walletId}
        monthKey={period.key}
        monthLabel={period.label}
        // Měsíc ve větě stejně jako v nadpisu („na červen“).
        titleMonthLabel={formatMonthTitle(
          period.key,
          period.availableMonths[0]?.value ?? period.key,
        )}
        // Nový rozpočet jen v posledních 12 měsících (rozhodnutí 33).
        canCreate={period.isRecent}
      />
    </div>
  );
}
