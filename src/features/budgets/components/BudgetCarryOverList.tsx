import { CopyPlus } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import SectionHeading from "@/components/ui/SectionHeading";
import { formatCurrency } from "@/lib/formatters";

import type { BudgetCarryOverItem } from "../budgetCarryOver";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

/*
 * Rozpočet, jehož kategorie jsou všechny archivované, převést nejde:
 * bez limitů by sledoval všechny výdaje měsíce (rozhodnutí 3).
 * Server to ověří znovu, tady jen místo tlačítka vysvětlení.
 */
function canCarryOver(item: BudgetCarryOverItem): boolean {
  return !item.hadCategories || Object.keys(item.categoryLimits).length > 0;
}

function describeCategories(item: BudgetCarryOverItem): string {
  const count = Object.keys(item.categoryLimits).length;

  if (count === 0) {
    return item.hadCategories ? "kategorie archivované" : "bez kategorií";
  }

  return `${count} ${count < 5 ? "kategorie" : "kategorií"}`;
}

/**
 * Rozpočty minulého měsíce, které ve vybraném měsíci ještě nejsou
 * (NEW-5, rozhodnuto 1. 12. 2026: nabídka je v měsíci, kam se
 * převádí). „Převést“ rozpočet rovnou založí s původním nastavením.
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

  // Právě převáděný rozpočet; tlačítka jsou mezitím vypnutá.
  pendingId: string | null;
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section className="mt-10">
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
            className="flex items-center justify-between gap-4 rounded-l-3xl @[90rem]/main:rounded-r-3xl bg-surface px-5 py-4 md:px-8"
          >
            <div className="min-w-0">
              <p className={cn(TEXT.item, "break-words text-foreground")}>
                {item.name}
              </p>

              <p className={cn(TEXT.text, "mt-0.5 text-foreground-muted")}>
                {formatCurrency(item.totalAmount)} · {describeCategories(item)}
              </p>
            </div>

            {canCarryOver(item) ? (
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
