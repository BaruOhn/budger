import BudgetSummaryChart from "@/components/budgets/BudgetSummaryChart";
import BudgetCategoryList from "@/components/budgets/BudgetCategoryList";
import BudgetHistoryList from "@/components/budgets/BudgetHistoryList";
import { BudgetDetailData } from "@/types/budgetDetail";

export default function BudgetDetailPage({
  data,
}: {
  data: BudgetDetailData;
}) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 pl-4 py-4">
      <BudgetSummaryChart total={data.total} spent={data.spent} />

      {data.showCategories && data.categories && (
        <BudgetCategoryList categories={data.categories} />
      )}

      <BudgetHistoryList history={data.history} />
    </div>
  );
}