import BudgetHistoryItem from "./BudgetHistoryItem";
import { BudgetHistoryItem as Item } from "../types";
import SectionHeading from "@/components/ui/SectionHeading";

export default function BudgetHistoryList({
  history,
}: {
  history: Item[];
}) {
  return (
    <section className="space-y-4">
      <SectionHeading title="Předchozí období" />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {history.map((item) => (
          <BudgetHistoryItem key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}