import Card from "@/components/ui/Card";
import SectionHeading from "@/components/ui/SectionHeading";
import ProgressBar from "@/components/ui/ProgressBar";
import { formatCurrency } from "@/lib/formatters";
import { CategoryItem } from "../types";

export function CategoryBreakdown({
  items,
}: {
  items: CategoryItem[];
}) {
  return (
    <Card className="p-6">
      <SectionHeading title="Podle kategorií" />

      <div className="mt-6 space-y-6">
        {items.map((item) => (
          <CategoryRow
            key={item.id}
            item={item}
          />
        ))}
      </div>
    </Card>
  );
}

function CategoryRow({
  item,
}: {
  item: CategoryItem;
}) {
  const tone =
    item.status === "safe"
      ? "success"
      : item.status === "danger"
        ? "danger"
        : "default";

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate font-bold text-foreground">
            {item.name}
          </p>

          <p className="text-xs font-bold uppercase tracking-wide text-foreground-disabled">
            zbývá {formatCurrency(item.remainingAmount)}
          </p>
        </div>

        <p className="shrink-0 font-bold text-foreground">
          {formatCurrency(item.spentAmount)}
        </p>
      </div>

      <ProgressBar
        value={item.progressPercent}
        tone={tone}
        className="h-2"
      />
    </div>
  );
}