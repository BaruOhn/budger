import Card from "@/components/ui/Card";
import SectionHeading from "@/components/ui/SectionHeading";
import { CategoryItem } from "@/types/dashboard";
import CategoryRow from "@/components/dashboard/CategoryRow";

export default function CategoryBreakdownCard({
  items,
}: {
  items: CategoryItem[];
}) {
  return (
    <Card className="p-6 bg-surface">
      <SectionHeading title="Podle kategorií" />

      <div className="mt-2 space-y-5">
        {items.map((item) => (
          <CategoryRow key={item.id} item={item} />
        ))}
      </div>
    </Card>
  );
}