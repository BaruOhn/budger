import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import { TrendingUp } from "lucide-react";

export default function SummaryCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: typeof TrendingUp;
  tone:
    | "income"
    | "expense"
    | "positive"
    | "negative"
    | "neutral";
}) {
  return (
    <div
      className={cn(
        "rounded-3xl p-4",
        "md:p-5",

        tone === "income" &&
          "border-success/20 bg-success-subtle",

        tone === "expense" &&
          "border-border bg-surface-subtle",

        tone === "positive" &&
          "border-success/20 bg-success-subtle",

        tone === "negative" &&
          "border-danger/20 bg-danger-subtle",

        tone === "neutral" &&
          "border-border bg-surface-subtle",
      )}
    >
      <div className="flex items-center gap-2">
        <Icon
          size={16}
          className={cn(
            tone === "income" &&
              "text-success",

            tone === "expense" &&
              "text-primary",

            tone === "positive" &&
              "text-success",

            tone === "negative" &&
              "text-danger",

            tone === "neutral" &&
              "text-foreground-muted",
          )}
        />

        <p className="text-sm font-bold text-foreground-muted">
          {label}
        </p>
      </div>

      <p
        className={cn(
          "mt-2 text-xl font-black tracking-tight md:text-2xl",

          tone === "income" &&
            "text-success",

          tone === "expense" &&
            "text-foreground",

          tone === "positive" &&
            "text-success",

          tone === "negative" &&
            "text-danger",

          tone === "neutral" &&
            "text-foreground",
        )}
      >
        {formatCurrency(value)}
      </p>
    </div>
  );
}