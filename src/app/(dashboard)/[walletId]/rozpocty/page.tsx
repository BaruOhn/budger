import MonthDropdown from "@/components/ui/MonthDropdown";
import PageHeader from "@/components/ui/PageHeader";

import BudgetsClientPage from "@/features/budgets/components/BudgetsClientPage";

import { getBudgetsPageData } from "@/features/budgets/queries";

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
    <div className="flex flex-col gap-6">
      <PageHeader
        title={period.label}
        titleAddon={
          <MonthDropdown
            value={period.key}
            options={period.availableMonths}
            searchParams={resolvedSearchParams}
          />
        }
      />

      <BudgetsClientPage
        data={data}
        walletId={walletId}
        monthKey={period.key}
        monthLabel={period.label}
      />
    </div>
  );
}
