import { ChevronLeft, ChevronRight, PiggyBank, WalletMinimal } from "lucide-react";
import SummaryDonutChart from "@/components/ui/SummaryDonutChart";
import { Button } from "@/components/ui/Button";
import { formatCurrency } from "@/lib/formatters";
import { SavingsGoal } from "../types";

export default function SavingsSummary({ 
  goal, 
  onNext, 
  onPrev, 
  hasNext, 
  hasPrev 
}: { 
  goal: SavingsGoal;
  onNext: () => void;
  onPrev: () => void;
  hasNext: boolean;
  hasPrev: boolean;
}) {
  const currentAmount = Math.max(goal.currentAmount, 0);
  const remainingAmount = Math.max(goal.targetAmount - goal.currentAmount, 0);

  // Vypočteme procenta pro donutchart
  const total = currentAmount + remainingAmount;
  const safeCurrent = total > 0 ? currentAmount : 0;
  const safeRemaining = total > 0 ? remainingAmount : 1; // Aby se vykreslil prázdný kruh

  return (
    <div className="flex w-full flex-col items-center py-6 bg-surface rounded-[40px] border border-border/40 shadow-sm">
      {/* Štítek s názvem cíle */}
      <div className="mb-6 inline-flex items-center gap-2 rounded-xl bg-background px-4 py-2 border border-border/50 shadow-sm">
        <WalletMinimal size={18} className="text-accent" />
        <span className="text-base font-black text-foreground">{goal.name}</span>
      </div>

      {/* Donut Chart s ikonou uprostřed */}
      <div className="relative">
        <SummaryDonutChart
          ariaLabel="Průběh spoření"
          segments={[
            { value: safeCurrent, color: "var(--color-accent)" },
            { value: safeRemaining, color: "var(--color-secondary)" },
          ]}
          sizeClassName="h-72 w-72 md:h-80 md:w-80"
          innerSizeClassName="h-48 w-48 md:h-52 md:w-52"
        />

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <PiggyBank size={100} className="text-foreground/10 md:size-24" strokeWidth={1} />
        </div>
      </div>

      {/* Navigace mezi cíli a částky */}
      <div className="mt-8 flex w-full items-center justify-center gap-6 px-4">
        <Button 
          variant="icon" 
          aria-label="Předchozí cíl" 
          onClick={onPrev} 
          disabled={!hasPrev}
          className={!hasPrev ? "opacity-30 cursor-not-allowed" : ""}
        >
          <ChevronLeft size={24} />
        </Button>

        <div className="text-center min-w-50">
          <p className="text-3xl font-black tracking-tight text-foreground md:text-4xl">
            {formatCurrency(goal.currentAmount)}
          </p>
          <p className="mt-1 text-sm font-bold text-foreground-muted uppercase tracking-widest">
            z cílových {formatCurrency(goal.targetAmount)}
          </p>
        </div>

        <Button 
          variant="icon" 
          aria-label="Další cíl" 
          onClick={onNext} 
          disabled={!hasNext}
          className={!hasNext ? "opacity-30 cursor-not-allowed" : ""}
        >
          <ChevronRight size={24} />
        </Button>
      </div>
    </div>
  );
}