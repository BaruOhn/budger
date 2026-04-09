import BudgetPage from "@/components/budgets/BudgetPage";
import { budgetsPageData } from "@/data/budgets";

export default function BudgetsRoute() {
  return <BudgetPage data={budgetsPageData} />;
}