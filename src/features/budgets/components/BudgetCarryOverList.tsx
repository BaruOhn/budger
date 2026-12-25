import { CopyPlus } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import SectionHeading from "@/components/ui/SectionHeading";
import { TEXT } from "@/components/ui/typography";
import { formatCurrency, pluralize } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import {
  canCarryOverBudget,
  type BudgetCarryOverItem,
} from "../budget-carry-over";

function describeCategories(item: BudgetCarryOverItem): string {
  const count = Object.keys(item.categoryLimits).length;

  if (count === 0) {
    return item.hadCategories ? "kategorie archivované" : "bez kategorií";
  }

  return `${count} ${pluralize(count, "kategorie", "kategorie", "kategorií")}`;
}

/**
 * Vykreslí rozpočty minulého měsíce, které ve vybraném měsíci ještě
 * nejsou. „Převést“ rozpočet rovnou založí s původním nastavením.
 */
export default function BudgetCarryOverList({
  monthLabel,
  items,
  onCarryOver,
  pendingId,
}: {
  // Minulý měsíc, např. „listopad 2026“.
  monthLabel: string;
  items: BudgetCarryOverItem[];
  onCarryOver: (item: BudgetCarryOverItem) => void;

  // Během převodu jsou tlačítka vypnutá.
  pendingId: string | null;
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    // Větší odstup odděluje nabídku od vlastních rozpočtů měsíce.
    <section className="mt-4">
      <div className={PAGE_GUTTER_RIGHT}>
        <SectionHeading title="Převést z minulého měsíce" className="mb-1" />

        <p className={cn(TEXT.text, "mb-4 text-foreground-muted")}>
          Rozpočty za {monthLabel}, které v tomto měsíci ještě nemáš. Převedou
          se s původním nastavením a čerpáním od nuly, upravit je pak můžeš jako
          ostatní rozpočty.
        </p>
      </div>

      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between gap-4 rounded-bleed bg-surface px-5 py-4 md:px-8"
          >
            <div className="min-w-0">
              <p className={cn(TEXT.item, "wrap-break-word text-foreground")}>
                {item.name}
              </p>

              <p className={cn(TEXT.text, "mt-0.5 text-foreground-muted")}>
                {formatCurrency(item.totalAmount)} · {describeCategories(item)}
              </p>
            </div>

            {/* Server převod ověří znovu, tady místo tlačítka jen vysvětlíme proč ne. */}
            {canCarryOverBudget(item) ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onCarryOver(item)}
                disabled={pendingId !== null}
                aria-busy={pendingId === item.id}
                aria-label={`Převést rozpočet ${item.name} do tohoto měsíce`}
                className="w-auto shrink-0 gap-2 px-4"
              >
                <CopyPlus size={16} aria-hidden="true" />
                {pendingId === item.id ? "Převádím…" : "Převést"}
              </Button>
            ) : (
              <p
                className={cn(
                  TEXT.text,
                  "max-w-48 shrink-0 text-right text-foreground-muted",
                )}
              >
                Nejde převést, všechny kategorie jsou archivované
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
