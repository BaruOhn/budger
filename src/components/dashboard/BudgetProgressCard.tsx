import Card from "@/components/shared/Card";
import ProgressBar from "@/components/shared/ProgressBar";
import { ProgressCardData } from "@/types/dashboard";
import { calculatePercentage } from "@/lib/percentage";
import { formatCurrency } from "@/lib/currency";
import { ChevronRight } from "lucide-react";

export default function BudgetProgressCard({
  data,
}: {
  data: ProgressCardData;
}) {
  const progress = calculatePercentage(data.currentAmount, data.targetAmount);

  return (
    <Card className="p-6 bg-surface">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-black tracking-tight text-foreground">
            {data.title}
          </h2>
        </div>

        <ChevronRight className="mt-1 text-foreground/40" size={20} />
      </div>

      <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
        <p className="text-4xl font-extrabold tracking-tighter text-foreground">
          {formatCurrency(data.currentAmount)}
        </p>
        <p className="pb-1 text-sm font-semibold text-foreground/60">
          zbývá z {formatCurrency(data.targetAmount)}
        </p>
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between text-sm font-semibold text-foreground/60">
          <span>{progress} %</span>
        </div>
        <ProgressBar value={progress} />
      </div>

      <p className="mt-4 text-sm leading-6 text-foreground/75">{data.note}</p>
    </Card>
  );
}