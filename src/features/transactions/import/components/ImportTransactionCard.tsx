import { Check, Copy, EyeOff } from "lucide-react";

import Checkbox from "@/components/ui/Checkbox";
import { cn } from "@/lib/utils";
import type {
  EditableImportRow,
  ImportReviewCategoryOption,
  ImportReviewRepeatOption,
  ImportReviewSavingsGoalOption,
  ImportReviewTagOption,
  UpdateEditableImportRow,
} from "../types";
import { getRowPickerValue } from "../utils/import-review";
import { AmountField, EDITABLE_TEXT_CLASS, TypeSwitch } from "./AmountEditor";
import { CategoryPicker } from "./CategoryPicker";
import { CompactTagPicker } from "../../../tags/components/CompactTagPicker";
import { RepeatPicker } from "./RepeatPicker";
import { RowDatePicker } from "./RowDatePicker";
import { TEXT } from "@/components/ui/typography";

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
 * Řádek kontroly importu (FE-27) ve dvou oddělených částech:
 *
 * 1. Transakce – co přišlo z banky: název, pod ním datum, opakování
 *    a případná duplicita; vpravo částka a pod ní přepínač − / +.
 * 2. Zařazení – kategorie a štítky, nejdůležitější úkol importu, proto
 *    ve vlastní části (na mobilu pod čarou, od 56 rem ve vlastním
 *    sloupci za svislou čarou). Kategorie je pilulka v barvě kategorie.
 *
 * Vlevo výběr a pod ním / vedle něj zařazení do importu (fajfka).
 * Všechny prvky s podkladem mají výšku 32 px. Pole pro psaní (název,
 * částka) jsou podtržený text s podkladem při najetí, výběry mají šipku
 * ▾, přidání „+“, přepínače zvýrazněnou zvolenou volbu.
 *
 * Rozložení podle šířky obsahu (container query – sidebar šířku mění):
 *
 * - užší (i mobil):  ☐  název (delší se zalomí)          −749 Kč
 *                    ✓  datum ▾ · opak. ▾ · dupl.        [− +]
 *                       ────────────────────────────────────
 *                       [kategorie ▾]  štítky  [+ Štítek]
 * - od 56 rem:       ☐ ✓ | název          −749 Kč | [kategorie ▾]
 *                        | datum · opak.    [− +] | štítky [+ Štítek]
 */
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

  // Vyřazený řádek je potlačený, tlačítko zařazení zůstává výrazné.
  const dimmed = !row.included && "opacity-60";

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
        /*
         * Užší: ovládání | obsah (linka 1 název + částka, linka 2 údaje
         * + přepínač, pod čarou zařazení).
         * Od 56 rem: výběr | zařazení do importu | transakce | částka |
         * kategorie se štítky (pevná šířka, ve všech řádcích pod sebou).
         */
        "grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1",
        "@4xl/main:grid-cols-[auto_auto_minmax(0,1fr)_auto_16rem] @4xl/main:gap-x-4",
        "@6xl/main:grid-cols-[auto_auto_minmax(0,1fr)_auto_18rem]",
        "rounded-bleed px-3 py-3 md:px-4",
        "bg-surface transition-colors",

        /*
         * Pole v běžném řádku: vlastní tón `--row-field` – v tmavém
         * motivu světlejší než řádek (tmavší působila jako díry).
         * Teplý a vybraný řádek si proměnné přepínají níže.
         */
        !isWarm &&
          !selected && [
            "[--surface-subtle:var(--row-field)]",
            "[--surface-hover:var(--row-field-hover)]",
          ],

        /*
         * Chybějící kategorie: jemný teplý podklad. Prvky uvnitř řádku
         * používají barvy aplikace přes CSS proměnné – tady se jim
         * proměnné lokálně přepnou na teplou paletu, aby fialová
         * nepůsobila na zlatavém podkladu cize.
         */
        isWarm && [
          "bg-attention-subtle",
          "[--surface-subtle:var(--attention-field)]",
          "[--surface-hover:var(--attention-field-hover)]",
          "[--surface-active:var(--attention-field)]",
          "[--primary-subtle:var(--attention-field)]",
          "[--primary:var(--attention-strong)]",
          "[--primary-foreground:var(--attention-strong-foreground)]",
          // Zaměření polí v teplém tónu – fialový ring na žluté nesedí.
          "[--focus-ring:var(--attention-strong)]",
        ],

        /*
         * Vybraný řádek je fialový a pole v něm o stupeň sytější. Platí
         * i pro výzvu „Vyber kategorii“: žlutá pilulka na fialové nedávala
         * smysl, chybějící kategorii tu ukazuje zlatavý text a ikona.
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
      {/*
       * Ovládání vlevo: výběr pro hromadnou úpravu a pod ním (od 56 rem
       * vedle něj) zařazení do importu, obojí na středu svého místa.
       */}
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

      {/*
       * Linka 1: název a částka. Na užší šířce jedna řada (název vlevo,
       * částka vpravo), od 56 rem se obal „rozpustí“ (`contents`) a obě
       * části jdou do svých sloupců.
       */}
      <div className="col-start-2 row-start-1 flex min-w-0 items-start justify-between gap-3 @4xl/main:contents">
        {/*
         * Název: celý, delší se zalomí na další řádek (zkrácený „…“ byl
         * na mobilu matoucí). Pole je `textarea`, které roste s textem:
         * skrytá kopie textu ve stejné buňce mřížky určuje šířku i výšku.
         * Nový řádek do názvu nepatří – Enter pole opustí a zalomení
         * z vloženého textu se nahradí mezerou.
         *
         * Že jde text přepsat, ukazuje jemné přerušované podtržení (stejné
         * jako u částky) a podklad při najetí – dvě tužky blízko sebe
         * působily neklidně. Zaměření jako pole formulářů (vnitřní ring).
         * Záporný okraj srovná text s údaji pod ním.
         */}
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
          {/* Velikost pole, ne názvu: při 15 px by Safari na iPhonu přiblížil. */}
          <span
            className={cn(
              TEXT.field,
              "inline-grid min-w-0 font-bold leading-6",
            )}
          >
            <span
              aria-hidden="true"
              className="invisible col-start-1 row-start-1 whitespace-pre-wrap break-words"
            >
              {(row.note || "Bez poznámky") + " "}
            </span>

            <textarea
              rows={1}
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
                "break-words bg-transparent text-foreground outline-none",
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

      {/*
       * Linka 2: údaje pod názvem (datum, opakování, možná duplicita)
       * a přepínač typu pod částkou. Na užší šířce jedna řada – údaje
       * mají všechno místo vedle přepínače a zalamují se uvnitř něj.
       * Řada je zarovnaná nahoru (s fajfkou vlevo); jedna linka údajů
       * je na středu 32 px vysokého přepínače (`min-h-8`).
       */}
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

      {/*
       * Zařazení – kategorie a štítky, oddělené od údajů transakce:
       * na užší šířce pod čarou v jedné lince, od 56 rem ve vlastním
       * sloupci za svislou čarou (kategorie nahoře, štítky pod ní).
       */}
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
