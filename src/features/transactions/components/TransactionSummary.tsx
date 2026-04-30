import { formatCurrency } from "@/shared/lib/formatters";
import PageHeader from "@/components/ui/PageHeader";
import SummaryDonutChart from "@/components/ui/SummaryDonutChart";
import { TransactionSummaryData } from "../types";
import { cn } from "@/shared/lib/utils";

export default function TransactionSummary({
  data,
}: {
  data: TransactionSummaryData;
}) {
  // Původní logika výpočtu poměru
  const expenses = Math.abs(data.totalExpenses);
  const income = Math.max(data.totalIncome, 0);
  const total = income + expenses;
  
  const expenseRatio = total <= 0 ? 50 : Math.round((expenses / total) * 100);
  const incomeRatio = 100 - expenseRatio;

  return (
    <PageHeader
      label="Transakce"
      title={data.periodLabel}
      // rightContent={
      //   <SummaryDonutChart
      //     ariaLabel="Poměr příjmů a výdajů"
      //     segments={[
      //       { value: expenseRatio, color: "var(--color-secondary)" },
      //       { value: incomeRatio, color: "var(--color-background)" },
      //     ]}
      //     legend={[
      //       {
      //         id: "expenses",
      //         label: "Výdaje",
      //         valueLabel: `${expenseRatio} %`,
      //         colorClassName: "bg-secondary",
      //       },
      //       {
      //         id: "rest",
      //         label: "Zbytek",
      //         valueLabel: `${incomeRatio} %`,
      //         colorClassName: "bg-background",
      //       },
      //     ]}
      //   />
      // }
    >
      <div className="grid gap-6 sm:grid-cols-3">
        <SummaryCard label="Příjmy" value={data.totalIncome} variant="success" />
        <SummaryCard label="Výdaje" value={data.totalExpenses} variant="default" />
        <SummaryCard label="Bilance" value={data.balance} variant="accent" />
      </div>
    </PageHeader>
  );
}

function SummaryCard({ label, value, variant }: { label: string, value: number, variant: 'success' | 'default' | 'accent' }) {
  const colorClass = {
    success: "text-success",
    default: "text-foreground",
    accent: "text-accent",
  }[variant];

  return (
    <div>
      <p className="text-sm font-bold text-foreground-muted">{label}</p>
      <p className={cn("mt-1 text-xl font-black md:text-2xl", colorClass)}>
        {formatCurrency(value)}
      </p>
    </div>
  );
}