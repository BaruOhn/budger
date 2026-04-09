import Card from "@/components/shared/Card";
import ProgressBar from "@/components/shared/ProgressBar";
import { ProgressCardData } from "@/types/dashboard";
import { calculatePercentage } from "@/lib/percentage";
import { formatCurrency } from "@/lib/currency";

export default function SavingsGoalCard({
  data,
}: {
  data: ProgressCardData;
}) {
  const progress = calculatePercentage(data.currentAmount, data.targetAmount);

  return (
    <Card className="p-6 bg-surface">
      <h2 className="text-xl font-black tracking-tight text-foreground">
        {data.title}
      </h2>

      <div className="mt-4 flex flex-wrap items-end gap-x-3 gap-y-2">
        <p className="text-4xl font-extrabold tracking-tighter text-foreground">
          {formatCurrency(data.currentAmount)}
        </p>
        <p className="pb-1 text-sm font-semibold text-foreground/60">
          naspořeno z {formatCurrency(data.targetAmount)}
        </p>
      </div>

      <div className="mt-5">
        <ProgressBar value={progress} tone="success" />
      </div>

      <p className="mt-4 text-sm leading-6 text-foreground/75">{data.note}</p>
    </Card>
  );
}