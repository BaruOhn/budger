"use client";

import type { CSSProperties } from "react";
import { ChevronDown, Tag } from "lucide-react";

import { TEXT } from "@/components/ui/typography";
import InlinePicker from "@/components/ui/InlinePicker";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import CategoryOptionList from "@/features/categories/components/CategoryOptionList";
import { displayColorWithAlpha } from "@/lib/displayColor";
import { cn } from "@/lib/utils";

import type {
  ImportReviewCategoryOption,
  ImportReviewSavingsGoalOption,
  TransactionType,
} from "../types";
import { toSavingsGoalPickerValue } from "../utils/importReview";

interface CategoryPickerProps {
  value: string;
  categories: ImportReviewCategoryOption[];
  // Cíle spoření nabízené pod kategoriemi (vklad / výběr podle směru).
  savingsGoals: ImportReviewSavingsGoalOption[];
  direction: TransactionType;
  missing: boolean;
  disabled: boolean;
  onChange: (value: string) => void;

  // Text tlačítka bez výběru (hromadné přiřazení v liště importu).
  placeholder?: string;

  /*
   * Hlavní prvek řádku importu (FE-27): větší písmo a ikona, výška 32 px jako ostatní prvky řádku s podkladem.
   * Lišta hromadné úpravy používá menší výchozí velikost.
   */
  prominent?: boolean;
}

/**
 * Kategorie nebo cíl spoření v řádku kontroly importu (MOD1c2): kompaktní
 * tlačítko v řádku, po kliknutí nabídka se stejným seznamem kategorií
 * jako v oknech a pod ním skupina „Spoření“ (vklad do / výběr z cíle).
 */
export function CategoryPicker({
  value,
  categories,
  savingsGoals,
  direction,
  missing,
  disabled,
  onChange,
  placeholder,
  prominent = false,
}: CategoryPickerProps) {
  const goalPrefix = direction === "expense" ? "Vklad do" : "Výběr z";

  const categoryOptions = categories.map((category) => ({
    value: category.value,
    label: category.label,
    icon: category.icon,
    color: category.color,
  }));

  const goalOptions = savingsGoals.map((goal) => ({
    value: toSavingsGoalPickerValue(goal.value),
    label: `${goalPrefix}: ${goal.label}`,
    icon: goal.icon,
    color: goal.color,
  }));

  const selected = [...categoryOptions, ...goalOptions].find(
    (option) => option.value === value,
  );

  return (
    <InlinePicker
      label="Kategorie nebo cíl spoření"
      renderTrigger={(triggerProps) => (
        // Tlačítko v řádku – vzhled zůstává kompaktní jako dřív.
        <button
          {...triggerProps}
          type="button"
          disabled={disabled}
          aria-label={
            placeholder && !selected
              ? placeholder
              : `Kategorie nebo cíl spoření: ${selected?.label ?? "nevybráno"}`
          }
          className={cn(
            "flex w-full min-w-0 items-center gap-2 rounded-full",
            prominent
              ? [TEXT.strong, "h-8 pl-1 pr-3"]
              : [TEXT.caption, "h-8 rounded-full px-2.5 font-bold"],
            "text-left",
            "transition-[background-color,border-color]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
            "disabled:cursor-not-allowed disabled:opacity-60",
            /*
             * Chybějící kategorie: pole o stupeň sytější než teplý podklad
             * řádku, aby s ním nesplývalo. Zvolená kategorie má podklad
             * ve své barvě (průhlednost jako u ikony cíle spoření) – je to
             * hlavní prvek řádku a tlačítko výběru se tak liší od šedého
             * pole částky.
             */
            missing
              ? "bg-attention-field text-attention-strong hover:bg-attention-field-hover"
              : selected
                ? "bg-(--category-bg) text-foreground hover:bg-(--category-bg-hover)"
                : "bg-surface-subtle text-foreground hover:bg-surface-hover",
          )}
          style={
            selected && !missing
              ? ({
                  "--category-bg": displayColorWithAlpha(selected.color, 16),
                  "--category-bg-hover": displayColorWithAlpha(
                    selected.color,
                    26,
                  ),
                } as CSSProperties)
              : undefined
          }
        >
          {selected ? (
            <CategoryIcon
              icon={selected.icon}
              color={selected.color}
              size={prominent ? 22 : 18}
            />
          ) : (
            <Tag
              size={prominent ? 14 : 12}
              aria-hidden="true"
              className={cn("shrink-0", prominent && "ml-1.5")}
            />
          )}

          <span className="min-w-0 flex-1 truncate">
            {selected?.label ??
              placeholder ??
              (missing ? "Vyber kategorii" : "Bez kategorie")}
          </span>

          <ChevronDown
            size={prominent ? 14 : 12}
            aria-hidden="true"
            className="shrink-0 opacity-60"
          />
        </button>
      )}
    >
      {(close) => {
        const pick = (next: string) => {
          onChange(next);
          close();
        };

        return (
          <div className="space-y-4 p-1">
            <section className="space-y-2">
              <h3 className={cn(TEXT.strong, "text-foreground-muted")}>
                Kategorie
              </h3>

              <CategoryOptionList
                ariaLabel="Kategorie"
                compact
                categories={categoryOptions}
                value={value}
                onChange={pick}
                emptyDescription="Pro tento směr platby zatím není vytvořená žádná aktivní kategorie."
              />
            </section>

            {goalOptions.length > 0 && (
              <section className="space-y-2">
                <h3 className={cn(TEXT.strong, "text-foreground-muted")}>
                  Spoření
                </h3>

                <CategoryOptionList
                  ariaLabel="Cíle spoření"
                  compact
                  categories={goalOptions}
                  value={value}
                  onChange={pick}
                  emptyDescription=""
                />
              </section>
            )}

            {/* Dřív volba „Bez kategorie“ v seznamu. */}
            {value && (
              <button
                type="button"
                onClick={() => pick("")}
                className={cn(
                  TEXT.strong,
                  "w-full rounded-full px-4 py-2 text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground",
                )}
              >
                Zrušit výběr
              </button>
            )}
          </div>
        );
      }}
    </InlinePicker>
  );
}
