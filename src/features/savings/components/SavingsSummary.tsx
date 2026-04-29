import { ChevronLeft, ChevronRight, PiggyBank, WalletMinimal } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import SummaryDonutChart from "@/components/ui/SummaryDonutChart";
import { Button } from "@/components/ui/Button";
import { formatCurrency } from "@/shared/lib/formatters";
import { SavingsGoal } from "../types";

export default function SavingsSummary({ goal }: { goal: SavingsGoal }) {
  const currentAmount = Math.max(goal.currentAmount, 0);
  const remainingAmount = Math.max(goal.targetAmount - goal.currentAmount, 0);

  return (
    <PageHeader
      label="Spoření"
      title="Cíle a vklady"
      rightContent={
        <div className="flex w-full flex-col items-center">
          {/* Štítek s názvem cíle */}
          <div className="mb-6 inline-flex items-center gap-2 rounded-xl bg-surface px-4 py-2 border border-border shadow-sm">
            <WalletMinimal size={18} className="text-accent" />
            <span className="text-base font-black text-foreground">{goal.name}</span>
          </div>

          {/* Donut Chart s ikonou uprostřed */}
          <div className="relative">
            <SummaryDonutChart
              ariaLabel="Průběh spoření"
              segments={[
                { value: currentAmount, color: "var(--color-accent)" },
                { value: remainingAmount, color: "var(--color-secondary)" },
              ]}
              sizeClassName="h-72 w-72 md:h-80 md:w-80"
              innerSizeClassName="h-48 w-48 md:h-52 md:w-52"
            />

            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <PiggyBank size={100} className="text-foreground/10 md:size-24" strokeWidth={1} />
            </div>
          </div>

          {/* Navigace mezi cíli a částky */}
          <div className="mt-8 flex w-full items-center justify-center gap-6">
            <Button variant="icon" aria-label="Předchozí cíl">
              <ChevronLeft size={24} />
            </Button>

            <div className="text-center">
              <p className="text-3xl font-black tracking-tight text-foreground md:text-4xl">
                {formatCurrency(goal.currentAmount)}
              </p>
              <p className="mt-1 text-sm font-bold text-foreground-muted uppercase tracking-widest">
                z cílových {formatCurrency(goal.targetAmount)}
              </p>
            </div>

            <Button variant="icon" aria-label="Další cíl">
              <ChevronRight size={24} />
            </Button>
          </div>
        </div>
      }
    />
  );
}