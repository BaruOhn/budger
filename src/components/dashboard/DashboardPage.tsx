import DashboardLayout from "@/components/dashboard/DashboardLayout";
import SummaryCard from "@/components/dashboard/SummaryCard";
import MetricCard from "@/components/dashboard/MetricCard";
import InsightCard from "@/components/dashboard/InsightCard";
import BudgetProgressCard from "@/components/dashboard/BudgetProgressCard";
import SavingsGoalCard from "@/components/dashboard/SavingsGoalCard";
import CategoryBreakdownCard from "@/components/dashboard/CategoryBreakdownCard";
import FloatingActionButton from "@/components/shared/buttons/FloatingActionButton";
import { transactionFloatingActions } from "@/constants/floatingActions";
import { DashboardData } from "@/types/dashboard";

export default function DashboardPage({ data }: { data: DashboardData }) {
  const { overview, income, expenses, insight, budget, savings, categories } = data;

  return (
    <div className="relative px-2 py-2 md:px-4 md:py-4">
      <DashboardLayout
        leftColumn={
          <>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <div className="lg:col-span-1">
                <SummaryCard data={overview} />
              </div>

              <div className="lg:col-span-1">
                <MetricCard
                  label={income.label}
                  amount={income.amount}
                  tone={income.tone}
                />
              </div>

              <div className="lg:col-span-1">
                <MetricCard
                  label={expenses.label}
                  amount={expenses.amount}
                  tone={expenses.tone}
                />
              </div>
            </div>

            <InsightCard data={insight} />

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <BudgetProgressCard data={budget} />
              <SavingsGoalCard data={savings} />
            </div>
          </>
        }
        rightColumn={<CategoryBreakdownCard items={categories} />}
      />

      <FloatingActionButton actions={transactionFloatingActions} />
    </div>
  );
}