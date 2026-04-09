import BudgetDetailPage from "@/components/budgets/BudgetDetailPage";
import { budgetDetailData } from "@/data/budgetDetail";

export default function BudgetDetailRoute() {
  return <BudgetDetailPage data={budgetDetailData} />;
}