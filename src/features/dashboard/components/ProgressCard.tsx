import Card from "@/components/ui/Card";
import ProgressBar from "@/components/ui/ProgressBar";
import {
  calculatePercentage,
  formatCurrency,
} from "@/lib/formatters";
import { ChevronRight } from "lucide-react";
import { ProgressCardData } from "../types";
import { cn } from "@/lib/utils";

export function ProgressCard({
  data,
}: {
  data: ProgressCardData;
}) {
  const progress = calculatePercentage(
    data.currentAmount,
    data.targetAmount,
  );

  const isSavings = data.variant === "savings";

  return (
    <Card className="p-6 transition-colors hover:bg-surface-hover cursor-pointer">
      <div className="mb-4 flex items-start justify-between gap-4">
        <h2 className="text-xl font-black tracking-tight text-foreground">
          {data.title}
        </h2>

        <ChevronRight
          className="text-foreground-muted"
          size={20}
        />
      </div>

      <div className="flex flex-wrap items-baseline gap-x-3">
        <p className="text-4xl font-black tracking-tighter text-foreground">
          {formatCurrency(data.currentAmount)}
        </p>

        <p className="text-sm font-bold text-foreground-muted">
          {isSavings ? "naspořeno z" : "zbývá z"}{" "}
          {formatCurrency(data.targetAmount)}
        </p>
      </div>

      <div className="mt-6">
        <div className="mb-2 flex justify-between text-xs font-black">
          <span
            className={cn(
              isSavings
                ? "text-success"
                : "text-primary",
            )}
          >
            {progress}%
          </span>
        </div>

        <ProgressBar
          value={progress}
          tone={isSavings ? "success" : "default"}
        />
      </div>

      <p className="mt-4 text-sm font-medium leading-relaxed text-foreground-muted">
        {data.note}
      </p>
    </Card>
  );
}