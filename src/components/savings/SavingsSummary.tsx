import { ChevronLeft, ChevronRight, PiggyBank, WalletMinimal } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import SummaryDonutChart from "@/components/shared/SummaryDonutChart";
import { formatCurrency } from "@/lib/currency";
import { SavingsGoal } from "@/types/savings";

export default function SavingsSummary({
  goal,
}: {
  goal: SavingsGoal;
}) {
  const currentAmount = Math.max(goal.currentAmount, 0);
  const remainingAmount = Math.max(goal.targetAmount - goal.currentAmount, 0);

  return (
    <PageHeader
      label="Spoření"
      title="Cíle a vklady"
      rightContent={
        <div className="flex w-full flex-col items-center">
          <div className="mb-5 inline-flex items-center gap-2 rounded-xl bg-surface px-4 py-2 shadow-[inset_0_0_0_1px_rgba(26,31,43,0.12)] dark:shadow-[inset_0_0_0_1px_rgba(252,250,245,0.14)]">
            <WalletMinimal size={18} className="text-foreground/75" />
            <span className="text-base font-black text-foreground">{goal.name}</span>
          </div>

          <div className="relative">
            <SummaryDonutChart
              ariaLabel="Průběh spoření"
              segments={[
                { value: currentAmount, color: "var(--color-secondary)" },
                { value: remainingAmount, color: "var(--color-background)" },
              ]}
              sizeClassName="h-72 w-72 md:h-80 md:w-80"
              innerSizeClassName="h-48 w-48 md:h-52 md:w-52"
            />

            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <PiggyBank size={108} className="text-foreground/85 md:size-31" />
            </div>
          </div>

          <div className="mt-6 flex w-full items-center justify-center gap-4">
            <button
              type="button"
              aria-label="Předchozí cíl"
              className="flex h-10 w-10 items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-primary hover:text-accent"
            >
              <ChevronLeft size={24} />
            </button>

            <div className="text-center">
              <p className="text-3xl font-black tracking-tight text-foreground">
                {formatCurrency(goal.currentAmount)} / {formatCurrency(goal.targetAmount)}
              </p>
              <p className="mt-1 text-lg font-extrabold text-foreground/75">
                Našetřeno celkem
              </p>
            </div>

            <button
              type="button"
              aria-label="Další cíl"
              className="flex h-10 w-10 items-center justify-center rounded-full text-foreground/70 transition-colors hover:bg-primary hover:text-accent"
            >
              <ChevronRight size={24} />
            </button>
          </div>
        </div>
      }
    />
  );
}