import { Check, Copy, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import type {
  EditableImportRow,
  ImportReviewCategoryOption,
  ImportReviewRepeatOption,
  ImportReviewSavingsGoalOption,
  ImportReviewTagOption,
  UpdateEditableImportRow,
} from "../types";
import { getRowPickerValue } from "../utils/importReview";
import { AmountEditor } from "./AmountEditor";
import { CategoryPicker } from "./CategoryPicker";
import { CompactTagPicker } from "../../../tags/components/CompactTagPicker";
import { RepeatPicker } from "./RepeatPicker";
import { RowDatePicker } from "./RowDatePicker";

interface ImportTransactionCardProps {
  row: EditableImportRow;
  selected: boolean;
  categories: ImportReviewCategoryOption[];
  savingsGoals: ImportReviewSavingsGoalOption[];
  tags: ImportReviewTagOption[];
  repeats: ImportReviewRepeatOption[];
  updateRow: UpdateEditableImportRow;
  // Hodnota ze seznamu: kategorie, nebo cíl spoření.
  onTargetChange: (rowId: string, value: string) => void;
  toggleTag: (rowId: string, tagId: string) => void;
  onToggleSelected: () => void;
  onToggleIncluded: () => void;
}

export function ImportTransactionCard({
  row,
  selected,
  categories,
  savingsGoals,
  tags,
  repeats,
  updateRow,
  onTargetChange,
  toggleTag,
  onToggleSelected,
  onToggleIncluded,
}: ImportTransactionCardProps) {
  const visibleCategories = categories.filter(
    (category) => category.type === row.type,
  );

  const isSavingsRow = Boolean(row.savingsGoalId);

  const isMissingCategory = row.included && !row.categoryId && !isSavingsRow;

  const isWarm = isMissingCategory && !selected;

  const handleTypeChange = (type: EditableImportRow["type"]) => {
    updateRow(row.id, "type", type);

    // Kategorie příjmu nemusí být platná pro výdaj
    // a naopak, proto ji při změně typu zrušíme.
    // Cíl spoření zůstane: z vkladu se stane výběr a naopak.
    updateRow(row.id, "categoryId", "");
  };

  return (
    <article
      className={cn(
        "group flex flex-col gap-4",
        "rounded-l-3xl @[90rem]/main:rounded-r-3xl px-4 py-3",
        "md:flex-row md:items-center",

        row.included
          ? ["bg-surface", "hover:bg-surface-hover"]
          : ["bg-surface-subtle", "opacity-60"],

        /*
         * Chybějící kategorie: jemný teplý podklad. Prvky uvnitř řádku
         * (pole, najetí, zaškrtávátko, tlačítko zařazení, opakování)
         * používají barvy aplikace přes CSS proměnné – tady se jim
         * proměnné lokálně přepnou na teplou paletu, aby fialová
         * nepůsobila na zlatavém podkladu cize. Vybraný řádek zůstává
         * fialový, aby výběr byl poznat.
         */
        isWarm && [
          "bg-attention-subtle hover:bg-attention-hover",
          "[--surface-subtle:var(--attention-field)]",
          "[--surface-hover:var(--attention-field-hover)]",
          "[--surface-active:var(--attention-field)]",
          "[--primary-subtle:var(--attention-field)]",
          "[--primary:var(--attention-strong)]",
          "[--primary-foreground:var(--attention-strong-foreground)]",
        ],

        selected && "bg-primary-subtle",
      )}
    >
      <div className="flex shrink-0 items-center gap-3">
        <input
          type="checkbox"
          checked={selected}
          disabled={!row.included}
          onChange={onToggleSelected}
          title="Vybrat pro hromadnou úpravu"
          aria-label="Vybrat pro hromadnou úpravu"
          className="
            h-4 w-4
            cursor-pointer
            rounded
            border-border
            accent-primary
            disabled:cursor-not-allowed
            disabled:opacity-40
          "
        />

        <button
          type="button"
          onClick={onToggleIncluded}
          title={row.included ? "Vyřadit z importu" : "Vrátit do importu"}
          aria-label={row.included ? "Vyřadit z importu" : "Vrátit do importu"}
          className={cn(
            "flex size-10 shrink-0",
            "items-center justify-center",
            "rounded-full transition-colors",

            row.included
              ? [
                  "bg-primary-subtle",
                  "text-primary",
                  "hover:bg-primary",
                  "hover:text-primary-foreground",
                ]
              : [
                  "bg-surface-active",
                  "text-foreground-disabled",
                  "hover:bg-surface-hover",
                  "hover:text-foreground",
                ],
          )}
        >
          {row.included ? <Check size={20} /> : <EyeOff size={20} />}
        </button>
      </div>

      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <input
          value={row.note}
          disabled={!row.included}
          onChange={(event) => updateRow(row.id, "note", event.target.value)}
          placeholder="Bez poznámky"
          aria-label="Poznámka transakce"
          className="
            -ml-1
            w-full truncate
            rounded-3xl
            bg-transparent
            px-1 py-0.5
            text-[15px] font-bold md:text-base
            text-foreground
            outline-none
            transition-colors
            placeholder:text-foreground/30
            hover:bg-surface-hover
            focus:bg-surface-hover
            disabled:cursor-not-allowed
          "
        />

        <div
          className="
            mt-1
            flex items-center gap-3
            px-1
            text-xs
            text-foreground-muted
          "
        >
          <RowDatePicker
            value={row.date}
            disabled={!row.included}
            onChange={(value) => updateRow(row.id, "date", value)}
          />

          {/* Vklad ani výběr se jako pravidelná platba opakovat nedá. */}
          {!isSavingsRow && (
            <RepeatPicker
              value={row.repeat}
              repeats={repeats}
              disabled={!row.included}
              onChange={(value) => updateRow(row.id, "repeat", value)}
            />
          )}

          {row.possibleDuplicate && (
            <span
              title="V peněžence už je pohyb se stejným datem, směrem peněz a částkou."
              className="
                flex items-center gap-1
                whitespace-nowrap
                rounded-full
                bg-warning/15
                px-2 py-0.5
                font-bold
                text-warning
              "
            >
              <Copy size={12} aria-hidden="true" />
              Možná duplicita
            </span>
          )}
        </div>
      </div>

      <div
        className="
          flex w-full shrink-0
          flex-col justify-center gap-2
          md:w-60
        "
      >
        <CategoryPicker
          value={getRowPickerValue(row)}
          categories={visibleCategories}
          savingsGoals={savingsGoals}
          direction={row.type}
          missing={isMissingCategory}
          disabled={!row.included}
          onChange={(value) => onTargetChange(row.id, value)}
        />

        {/* Vklady a výběry štítky nemají (stejně jako na stránce Spoření). */}
        {!isSavingsRow && (
          <CompactTagPicker
            selectedTagIds={row.tagIds}
            tags={tags}
            disabled={!row.included}
            onToggle={(tagId) => toggleTag(row.id, tagId)}
          />
        )}
      </div>

      <div
        className="
          flex w-full shrink-0
          flex-col justify-center
          md:w-40 md:items-end
        "
      >
        <AmountEditor
          value={row.amount}
          type={row.type}
          savings={isSavingsRow}
          disabled={!row.included}
          onAmountChange={(value) => updateRow(row.id, "amount", value)}
          onTypeChange={handleTypeChange}
        />
      </div>
    </article>
  );
}
