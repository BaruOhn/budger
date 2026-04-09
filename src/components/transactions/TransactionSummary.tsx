import { formatCurrency } from "@/lib/currency";
import PageHeader from "@/components/shared/PageHeader";
import SummaryDonutChart from "@/components/shared/SummaryDonutChart";
import { TransactionSummaryData } from "@/types/transactions";

function getExpenseRatio(totalIncome: number, totalExpenses: number) {
  const income = Math.max(totalIncome, 0);
  const expenses = Math.abs(totalExpenses);

  if (income <= 0 && expenses <= 0) return 50;
  if (income <= 0) return 100;

  return Math.min(Math.round((expenses / (income + expenses)) * 100), 100);
}

export default function TransactionSummary({
  data,
}: {
  data: TransactionSummaryData;
}) {
  const expenseRatio = getExpenseRatio(data.totalIncome, data.totalExpenses);
  const incomeRatio = 100 - expenseRatio;

  return (
    <PageHeader
      label="Transakce"
      title={data.periodLabel}
      rightContent={
        <SummaryDonutChart
          ariaLabel="Poměr příjmů a výdajů"
          segments={[
            { value: expenseRatio, color: "var(--color-secondary)" },
            { value: incomeRatio, color: "var(--color-background)" },
          ]}
          legend={[
            {
              id: "expenses",
              label: "Výdaje",
              valueLabel: `${expenseRatio} %`,
              colorClassName: "bg-secondary",
            },
            {
              id: "rest",
              label: "Zbytek",
              valueLabel: `${incomeRatio} %`,
              colorClassName: "bg-background",
              ringClassName: "ring-1 ring-secondary",
            },
          ]}
        />
      }
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <p className="text-sm font-bold text-foreground/50">Příjmy</p>
          <p className="mt-1 text-xl font-black text-success">
            {formatCurrency(data.totalIncome)}
          </p>
        </div>

        <div>
          <p className="text-sm font-bold text-foreground/50">Výdaje</p>
          <p className="mt-1 text-xl font-black text-foreground">
            {formatCurrency(data.totalExpenses)}
          </p>
        </div>

        <div>
          <p className="text-sm font-bold text-foreground/50">Bilance</p>
          <p className="mt-1 text-xl font-black text-accent">
            {formatCurrency(data.balance)}
          </p>
        </div>
      </div>
    </PageHeader>
  );
}