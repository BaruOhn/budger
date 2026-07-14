import {
  TrendingUp,
  TrendingDown,
  Scale,
} from "lucide-react";

import PageHeader from "@/components/ui/PageHeader";

import {
  TransactionSummaryData,
} from "../types";

import SummaryCard from "./SummaryCard";

export default function TransactionSummary({
  data,
  hasTransactions,
}: {
  data: TransactionSummaryData;
  hasTransactions: boolean;
}) {
  const balanceTone =
    data.balance > 0
      ? "positive"
      : data.balance < 0
        ? "negative"
        : "neutral";

  return (
    <PageHeader
      label="Transakce"
      title={data.periodLabel}
    >
      {hasTransactions && (
        <div className="grid gap-3 sm:grid-cols-3">
          <SummaryCard
            label="Příjmy"
            value={data.totalIncome}
            icon={TrendingUp}
            tone="income"
          />

          <SummaryCard
            label="Výdaje"
            value={data.totalExpenses}
            icon={TrendingDown}
            tone="expense"
          />

          <SummaryCard
            label="Bilance"
            value={data.balance}
            icon={Scale}
            tone={balanceTone}
          />
        </div>
      )}
    </PageHeader>
  );
}