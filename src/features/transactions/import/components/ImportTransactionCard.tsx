import { Check, Copy, EyeOff } from "lucide-react";

import Checkbox from "@/components/ui/Checkbox";
import { TEXT } from "@/components/ui/typography";
import CompactTagPicker from "@/features/tags/components/CompactTagPicker";
import { cn } from "@/lib/utils";

import { NOTE_MAX_LENGTH } from "../../constants";
import type {
  EditableImportRow,
  ImportReviewCategoryOption,
  ImportReviewRepeatOption,
  ImportReviewSavingsGoalOption,
  ImportReviewTagOption,
  UpdateEditableImportRow,
} from "../types";
import { getRowPickerValue } from "../utils/import-review";
import { canRepeatImportRow } from "../validation";
import { AmountField, EDITABLE_TEXT_CLASS, TypeSwitch } from "./AmountEditor";
import CategoryPicker from "./CategoryPicker";
import RepeatPicker from "./RepeatPicker";
import RowDatePicker from "./RowDatePicker";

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

/**
 * Vykreslí řádek kontroly importu ve dvou oddělených částech:
 *  - transakce (název, datum, částka, typ, opakování a případná duplicita) a
 *  - zařazení (kategorie a štítky).
 */
export default function ImportTransactionCard({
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
  const dimmed = !row.included && "opacity-60";

  const handleTypeChange = (type: EditableImportRow["type"]) => {
    updateRow(row.id, "type", type);

    /*
     * Kategorie příjmu nemusí být platná pro výdaj a naopak, proto ji
     * při změně typu zrušíme. Cíl spoření necháme, z vkladu bude výběr.
     */
    updateRow(row.id, "categoryId", "");

    // Z vkladu se změnou směru stane výběr, který opakování mít nemůže.
    if (!canRepeatImportRow({ ...row, type })) {
      updateRow(row.id, "repeat", "none");
    }
  };

  return (
    <article
      className={cn(
        "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1",
        "@4xl/main:grid-cols-[auto_auto_minmax(0,1fr)_auto_16rem] @4xl/main:gap-x-4",
        "@6xl/main:grid-cols-[auto_auto_minmax(0,1fr)_auto_18rem]",
        "rounded-bleed px-3 py-3 md:px-4",
        "bg-surface transition-colors",

        /*
         * Na podkladu řádku by pole splývala, proto jim dáme vlastní odstín.
         * Teplý a vybraný řádek ho nastaví níže.
         */
        !isWarm &&
          !selected && [
            "[--surface-subtle:var(--row-field)]",
            "[--surface-hover:var(--row-field-hover)]",
          ],

        // Teplý podklad upozorní na řádek bez kategorie, který brání dokončení importu.
        isWarm && [
          "bg-attention-subtle",
          "[--surface-subtle:var(--attention-field)]",
          "[--surface-hover:var(--attention-field-hover)]",
          "[--surface-active:var(--attention-field)]",
          "[--primary-subtle:var(--attention-field)]",
          "[--primary:var(--attention-strong)]",
          "[--primary-foreground:var(--attention-strong-foreground)]",
          "[--focus-ring:var(--attention-strong)]",
        ],

        /*
         * Vybraný řádek má fialový podklad i bez kategorie, chybějící
         * kategorii pak odlišíme jen barvou textu a ikonou.
         */
        selected && [
          "bg-selection-subtle",
          "[--surface-subtle:var(--selection-field)]",
          "[--surface-hover:var(--selection-field-hover)]",
          "[--surface-active:var(--selection-field-hover)]",
          "[--primary-subtle:var(--selection-field)]",
          "[--attention-field:var(--selection-field)]",
          "[--attention-field-hover:var(--selection-field-hover)]",
        ],
      )}
    >
      <Checkbox
        className="col-start-1 row-start-1 justify-self-center @4xl/main:row-span-2"
        checked={selected}
        disabled={!row.included}
        onChange={onToggleSelected}
        title="Vybrat pro hromadnou úpravu"
        ariaLabel="Vybrat pro hromadnou úpravu"
      />

      <button
        type="button"
        onClick={onToggleIncluded}
        title={row.included ? "Vyřadit z importu" : "Vrátit do importu"}
        aria-label={row.included ? "Vyřadit z importu" : "Vrátit do importu"}
        aria-pressed={row.included}
        className={cn(
          "col-start-1 row-start-2 self-start justify-self-center",
          "@4xl/main:col-start-2 @4xl/main:row-span-2 @4xl/main:row-start-1 @4xl/main:self-center",
          "flex size-8 items-center justify-center rounded-full transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
          row.included
            ? "bg-primary-subtle text-primary hover:bg-primary hover:text-primary-foreground"
            : "bg-surface-active text-foreground hover:bg-surface-hover",
        )}
      >
        {row.included ? <Check size={16} /> : <EyeOff size={16} />}
      </button>

      {/* Od šířky 56 rem rozdělíme název a částku do sloupců mřížky. */}
      <div className="col-start-2 row-start-1 flex min-w-0 items-start justify-between gap-3 @4xl/main:contents">
        <label
          className={cn(
            "-ml-1.5 flex min-w-0 max-w-full rounded-inner px-1.5 py-0.5",
            "@4xl/main:col-start-3 @4xl/main:row-start-1 @4xl/main:justify-self-start",
            "transition-[background-color,box-shadow]",
            "hover:bg-surface-hover",
            "focus-within:bg-surface-hover focus-within:ring-2 focus-within:ring-inset focus-within:ring-focus-ring/60",
            row.included ? "cursor-text" : "cursor-not-allowed",
            dimmed,
          )}
        >
          <span
            className={cn(
              TEXT.field,
              "inline-grid min-w-0 font-bold leading-6",
            )}
          >
            <span
              aria-hidden="true"
              className="invisible col-start-1 row-start-1 whitespace-pre-wrap wrap-break-word"
            >
              {(row.note || "Bez poznámky") + " "}
            </span>

            <textarea
              rows={1}
              maxLength={NOTE_MAX_LENGTH}
              value={row.note}
              disabled={!row.included}
              onChange={(event) =>
                updateRow(
                  row.id,
                  "note",
                  event.target.value.replace(/\s*\n\s*/g, " "),
                )
              }
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  event.currentTarget.blur();
                }
              }}
              placeholder="Bez poznámky"
              aria-label="Název transakce"
              className={cn(
                "col-start-1 row-start-1 h-full w-full min-w-0 resize-none overflow-hidden",
                "wrap-break-word bg-transparent text-foreground outline-none",
                EDITABLE_TEXT_CLASS,
                "placeholder:text-foreground/30 disabled:cursor-not-allowed",
              )}
            />
          </span>
        </label>

        <div
          className={cn(
            "shrink-0 @4xl/main:col-start-4 @4xl/main:row-start-1 @4xl/main:justify-self-end",
            dimmed,
          )}
        >
          <AmountField
            value={row.amount}
            type={row.type}
            savings={isSavingsRow}
            disabled={!row.included}
            onAmountChange={(value) => updateRow(row.id, "amount", value)}
          />
        </div>
      </div>

      {/* Od šířky 56 rem rozdělíme i datum, opakování a duplicitu do sloupců. */}
      <div className="col-start-2 row-start-2 flex min-w-0 items-start justify-between gap-3 self-start @4xl/main:contents">
        <div
          className={cn(
            TEXT.caption,
            "flex min-h-8 min-w-0 flex-1 flex-wrap content-center items-center gap-x-1 gap-y-1",
            "@4xl/main:col-start-3 @4xl/main:row-start-2",
            dimmed,
          )}
        >
          <RowDatePicker
            value={row.date}
            disabled={!row.included}
            onChange={(value) => updateRow(row.id, "date", value)}
          />

          {canRepeatImportRow(row) && (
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
              className={cn(
                TEXT.caption,
                "font-bold ml-1 flex items-center gap-1 whitespace-nowrap rounded-full bg-warning/15 px-2 py-0.5 text-warning",
              )}
            >
              <Copy size={11} aria-hidden="true" />
              Možná duplicita
            </span>
          )}
        </div>

        <div
          className={cn(
            "shrink-0 @4xl/main:col-start-4 @4xl/main:row-start-2 @4xl/main:justify-self-end",
            dimmed,
          )}
        >
          <TypeSwitch
            type={row.type}
            savings={isSavingsRow}
            disabled={!row.included}
            onTypeChange={handleTypeChange}
          />
        </div>
      </div>

      <div
        className={cn(
          "col-start-2 row-start-3 mt-1.5 flex min-w-0 flex-wrap items-center gap-2 border-t border-border/40 pt-2.5",
          "@4xl/main:col-start-5 @4xl/main:col-end-6 @4xl/main:row-span-2 @4xl/main:row-start-1",
          "@4xl/main:mt-0 @4xl/main:flex-col @4xl/main:flex-nowrap @4xl/main:items-stretch @4xl/main:gap-1.5",
          "@4xl/main:border-l @4xl/main:border-t-0 @4xl/main:pl-4 @4xl/main:pt-0",
          dimmed,
        )}
      >
        <div className="min-w-0 max-w-full">
          <CategoryPicker
            prominent
            value={getRowPickerValue(row)}
            categories={visibleCategories}
            savingsGoals={savingsGoals}
            direction={row.type}
            missing={isMissingCategory}
            disabled={!row.included}
            onChange={(value) => onTargetChange(row.id, value)}
          />
        </div>

        {/* Vklady a výběry štítky nemají (stejně jako na stránce Spoření). */}
        {!isSavingsRow && (
          <div className="min-w-0">
            <CompactTagPicker
              selectedTagIds={row.tagIds}
              tags={tags}
              disabled={!row.included}
              onToggle={(tagId) => toggleTag(row.id, tagId)}
            />
          </div>
        )}
      </div>
    </article>
  );
}
