import MonthDropdown from "@/components/ui/MonthDropdown";
import BudgetsClientPage from "@/features/budgets/components/BudgetsClientPage";
import { getBudgetsPageData } from "@/features/budgets/queries";
import { formatMonthTitle } from "@/lib/month-format";
import {
  HISTORY_MONTH_QUERY_PARAM,
  resolveHistoryPeriod,
} from "@/lib/month-period";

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
      <BudgetsClientPage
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
        canCreate={period.isRecent}
      />
    </div>
  );
}
