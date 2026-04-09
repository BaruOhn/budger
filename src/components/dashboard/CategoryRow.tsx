import ProgressBar from "@/components/shared/ProgressBar";
import { CategoryItem } from "@/types/dashboard";
import { formatCurrency } from "@/lib/currency";

function getProgressTone(status: CategoryItem["status"]) {
  switch (status) {
    case "safe":
      return "success";
    case "danger":
      return "danger";
    default:
      return "default";
  }
}

export default function CategoryRow({ item }: { item: CategoryItem }) {
  return (
    <div className="border-b border-secondary/40 pb-4 last:border-b-0 last:pb-0">
      <div className="mb-3 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate font-bold text-foreground">{item.name}</p>
          <p className="mt-1 text-sm text-foreground/55">
            zbývá {formatCurrency(item.remainingAmount)}
          </p>
        </div>

        <p className="whitespace-nowrap text-right font-extrabold text-foreground">
          {formatCurrency(item.spentAmount)}
        </p>
      </div>

      <ProgressBar
        value={item.progressPercent}
        tone={getProgressTone(item.status)}
      />
    </div>
  );
}