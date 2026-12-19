import { AlertCircle, Search, WalletCards, X } from "lucide-react";

import { Button } from "@/components/ui/Button";
import SegmentedControl, {
  type SegmentedOption,
} from "@/components/ui/SegmentedControl";
import { pluralize } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import type {
  ImportReviewCategoryOption,
  ImportReviewSavingsGoalOption,
  ImportReviewSummary,
  ReviewStatusFilter,
  ReviewTypeFilter,
  TransactionType,
} from "../types";

import { CategoryPicker } from "./CategoryPicker";
import { SelectAllRows } from "./SelectAllRows";
import { FilterChip } from "@/components/ui/FilterChip";
import { TEXT } from "@/components/ui/typography";

interface ImportReviewToolbarProps {
  fileName: string;
  summary: ImportReviewSummary;

  typeFilter: ReviewTypeFilter;
  statusFilter: ReviewStatusFilter;
  search: string;

  isPending: boolean;
  disableConfirm: boolean;

  selectedCount: number;
  selectedType: TransactionType | null;
  selectedTypeCounts: Record<TransactionType, number>;
  bulkCategories: ImportReviewCategoryOption[];
  savingsGoals: ImportReviewSavingsGoalOption[];

  onClearSelection: () => void;
  onKeepSelectedType: (type: TransactionType) => void;
  onExcludeSelectedRows: () => void;
  onApplyCategoryToSelectedRows: (categoryId: string) => void;

  onConfirm: () => void;
  onCancel: () => void;

  // Uloží rozpracovanou kontrolu a vrátí na stránku Import.
  onSaveForLater: () => void;
  onTypeFilterChange: (filter: ReviewTypeFilter) => void;
  onStatusFilterToggle: (filter: Exclude<ReviewStatusFilter, "all">) => void;
  onSearchChange: (value: string) => void;

  // Zaškrtávátko „Vybrat vše“ (zobrazené řádky).
  selectableVisibleCount: number;
  allVisibleSelected: boolean;
  someVisibleSelected: boolean;
  onToggleSelectVisible: () => void;
}

// „Vybrat vše“ s hodnotami panelu – v řádku filtrů i v liště výběru.
function SelectAll({
  label,
  className,
  ...props
}: ImportReviewToolbarProps & { label?: string; className?: string }) {
  return (
    <SelectAllRows
      selectableCount={props.selectableVisibleCount}
      allSelected={props.allVisibleSelected}
      someSelected={props.someVisibleSelected}
      onToggle={props.onToggleSelectVisible}
      label={label}
      className={className}
    />
  );
}

/**
 * Panel kontroly importu (FE-27).
 *
 * Rozložení řídí šířka samotného panelu (container query `toolbar`),
 * ne okna – sidebar i plovoucí lišta mají jinou šířku. Pro každou šířku
 * je pevně dané, kde co je (oblasti mřížky), takže se prvky nezalamují
 * nahodile a nezůstávají osamocené.
 *
 * 1. řádek – celý import: soubor se souhrnem, Zrušit import a dokončení.
 *    Pod 42 rem jsou dokončovací tlačítka na vlastním řádku napůl.
 * 2. řádek – seznam: „Vybrat vše“ | typ a stav ... hledání.
 *    Při výběru řádků ho nahradí hromadné úpravy (také s „Vybrat vše“).
 *
 * Od `md` panel zůstává nahoře při posouvání; na mobilu se posouvá
 * s obsahem a hromadné úpravy jsou v plovoucí liště nad navigací.
 */
export function ImportReviewToolbar(props: ImportReviewToolbarProps) {
  const { fileName, summary, isPending, selectedCount, onCancel } = props;

  return (
    <>
      <section
        /*
         * Vedlejší tlačítka v panelu mají podklad panelu, ne stránky.
         * Připnutí počítá prohlížeč od obsahu `main` (bez jeho horního
         * odsazení 32 px, jako u `PageHeader`) – `-top-6` přilepí panel
         * 8 px od horního okraje obrazovky (s `top-2` to bylo 40 px).
         */
        className="
          @container/toolbar
          [--button-secondary-bg:var(--surface)]
          z-30
          flex flex-col gap-3
          rounded-l-3xl @[90rem]/main:rounded-r-3xl
          bg-surface
          px-4 py-3
          md:sticky md:-top-6 md:shadow-md
        "
      >
        {/*
         * Úzký panel: soubor | Zrušit import, pod tím obě tlačítka
         * dokončení napůl. Od 42 rem vše v jednom řádku.
         */}
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 @2xl/toolbar:grid-cols-[minmax(0,1fr)_auto_auto]">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary">
              <WalletCards size={18} aria-hidden="true" />
            </div>

            <div className="min-w-0">
              {/* Název souboru není nadpis – h1 je nadpis stránky (PageHeader). */}
              <p
                className={cn(
                  TEXT.strong,
                  "truncate leading-tight text-foreground",
                )}
              >
                {fileName}
              </p>

              <p
                className={cn(
                  TEXT.caption,
                  "flex flex-wrap items-center gap-x-2",
                )}
              >
                <span>
                  {summary.includedRows}{" "}
                  {pluralize(
                    summary.includedRows,
                    "transakce",
                    "transakce",
                    "transakcí",
                  )}{" "}
                  k importu
                </span>

                {summary.skippedRows > 0 && (
                  <span>· {summary.skippedRows} vyřazeno</span>
                )}

                {summary.missingCategories > 0 && (
                  <span className="flex items-center gap-1 font-bold text-attention-strong">
                    · <AlertCircle size={13} aria-hidden="true" />
                    {summary.missingCategories} bez kategorie
                  </span>
                )}
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            onClick={onCancel}
            disabled={isPending}
            className="h-10 w-auto shrink-0 whitespace-nowrap rounded-full px-4"
          >
            Zrušit import
          </Button>

          <div className="col-span-2 flex items-center gap-2 @2xl/toolbar:col-span-1">
            <ImportActions {...props} />
          </div>
        </div>

        <hr className="border-border/40" />

        {/*
         * Hromadné úpravy nahradí filtry jen od `md`; na mobilu jsou
         * v plovoucí liště dole a filtry zůstávají.
         */}
        {selectedCount > 0 ? (
          <>
            <div className="hidden md:block">
              <SelectionBar {...props} />
            </div>

            <div className="md:hidden">
              <FiltersBar {...props} />
            </div>
          </>
        ) : (
          <FiltersBar {...props} />
        )}
      </section>

      {/*
       * Hromadná úprava na mobilu: plovoucí lišta nad spodní navigací
       * (stejná výška jako plovoucí „+“ na ostatních stránkách), jen
       * když jsou vybrané řádky.
       */}
      {selectedCount > 0 && (
        <div
          className="
            @container/toolbar
            [--button-secondary-bg:var(--surface)]
            fixed inset-x-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-40
            rounded-3xl bg-surface px-4 py-3 shadow-lg
            md:hidden
          "
        >
          <SelectionBar {...props} />
        </div>
      )}
    </>
  );
}

// Dokončit později a Dokončit import. Na úzkém panelu rovným dílem.
function ImportActions({
  isPending,
  disableConfirm,
  onConfirm,
  onSaveForLater,
}: ImportReviewToolbarProps) {
  return (
    <>
      {/*
       * Kontrolu jde přerušit: úpravy se uloží a import čeká
       * v Rozpracovaných importech na stránce Import.
       */}
      <Button
        variant="secondary"
        onClick={onSaveForLater}
        disabled={isPending}
        title="Úpravy se uloží a import najdeš na stránce Import v Rozpracovaných importech."
        className="h-10 flex-1 whitespace-nowrap rounded-full px-4 @2xl/toolbar:w-auto @2xl/toolbar:flex-none"
      >
        Dokončit později
      </Button>

      <Button
        variant="primary"
        onClick={onConfirm}
        disabled={disableConfirm}
        className="h-10 flex-1 whitespace-nowrap rounded-full px-6 @2xl/toolbar:w-auto @2xl/toolbar:flex-none"
      >
        {isPending ? "Ukládám…" : "Dokončit import"}
      </Button>
    </>
  );
}

function FiltersBar(props: ImportReviewToolbarProps) {
  const {
    summary,
    typeFilter,
    statusFilter,
    search,
    savingsGoals,
    onTypeFilterChange,
    onStatusFilterToggle,
    onSearchChange,
  } = props;

  const typeOptions: SegmentedOption<ReviewTypeFilter>[] = [
    { value: "all", label: "Vše" },
    { value: "expense", label: "Výdaje" },
    { value: "income", label: "Příjmy", tone: "success" },
    ...(savingsGoals.length > 0
      ? [{ value: "savings" as const, label: "Spoření" }]
      : []),
  ];

  /*
   * Šířka, od které se vše vejde do jednoho řádku: výběr 120 px, typ
   * 240, stav 200 (s „Možnými duplicitami“ 330), hledání nejméně 128
   * a mezery. Bez duplicit stačí 48 rem, s nimi 56 rem. Třídy musí být
   * v kódu celé (Tailwind je hledá v textu), proto dvě sady.
   */
  const wide =
    summary.possibleDuplicates > 0
      ? {
          bar: "@4xl/toolbar:flex-row @4xl/toolbar:items-center @4xl/toolbar:gap-3",
          filters: "@4xl/toolbar:order-2 @4xl/toolbar:flex-nowrap",
          pair: "@4xl/toolbar:contents",
          select:
            "@4xl/toolbar:order-1 @4xl/toolbar:border-r @4xl/toolbar:border-border/40 @4xl/toolbar:pr-3",
          search:
            "@4xl/toolbar:order-3 @4xl/toolbar:ml-auto @4xl/toolbar:min-w-32",
        }
      : {
          bar: "@3xl/toolbar:flex-row @3xl/toolbar:items-center @3xl/toolbar:gap-3",
          filters: "@3xl/toolbar:order-2 @3xl/toolbar:flex-nowrap",
          pair: "@3xl/toolbar:contents",
          select:
            "@3xl/toolbar:order-1 @3xl/toolbar:border-r @3xl/toolbar:border-border/40 @3xl/toolbar:pr-3",
          search:
            "@3xl/toolbar:order-3 @3xl/toolbar:ml-auto @3xl/toolbar:min-w-32",
        };

  return (
    /*
     * Dvě rozložení podle šířky panelu, nic se nezalamuje nahodile:
     *
     * - vše se vejde:  ☐ Vybrat vše | typ  stav ............ hledání
     *   (řádek se nezalamuje, při nedostatku místa se zúží hledání)
     * - jinak:         typ  stav           ← filtry (na mobilu typ
     *                  ☐ Vybrat vše [hledání]   a stav pod sebou)
     *
     * Hledání je vždy ve dvojici s „Vybrat vše“ (obal `pair`), takže
     * nikdy nezůstane samo na řádku. Svislé mezery jsou všude 8 px,
     * všechny prvky mají výšku 36 px.
     */
    <div className={cn("flex flex-col gap-2", wide.bar)}>
      {/* Filtry: typ a stav. */}
      <div
        className={cn(
          "flex min-w-0 flex-wrap items-center gap-2",
          wide.filters,
        )}
      >
        {/* Typ řádku – vždy jedna volba, jen tak široký jako jeho volby. */}
        <SegmentedControl
          size="sm"
          ariaLabel="Typ transakcí"
          options={typeOptions}
          value={typeFilter}
          onChange={onTypeFilterChange}
          className="max-w-full shrink-0 overflow-x-auto"
        />

        {/* Stav – zapíná se k libovolnému typu. */}
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <FilterChip
            label="Bez kategorie"
            count={summary.missingCategories}
            active={statusFilter === "missing-category"}
            onClick={() => onStatusFilterToggle("missing-category")}
            tone={summary.missingCategories > 0 ? "warning" : "default"}
          />

          {/* Jen když výpis nějaké možné duplicity má. */}
          {summary.possibleDuplicates > 0 && (
            <FilterChip
              label="Možné duplicity"
              count={summary.possibleDuplicates}
              active={statusFilter === "possible-duplicate"}
              onClick={() => onStatusFilterToggle("possible-duplicate")}
              tone="warning"
            />
          )}

          <FilterChip
            label="Vyřazené"
            count={summary.skippedRows}
            active={statusFilter === "excluded"}
            onClick={() => onStatusFilterToggle("excluded")}
          />
        </div>
      </div>

      {/*
       * Samostatné „Zrušit filtry“ tu není: objevovalo se uprostřed
       * panelu a posouvalo ostatní prvky. Každý filtr jde vypnout sám –
       * typ volbou „Vše“, stav dalším klepnutím na čip, hledání křížkem
       * v poli. Při prázdném výsledku nabízí reset prázdný stav seznamu.
       */}

      {/*
       * Dvojice „Vybrat vše“ a hledání – v úzkém panelu společný řádek
       * pod filtry (zarovnaný vlevo jako filtry), v širokém se obal
       * „rozpustí“ (`contents`): výběr jde na začátek, hledání na konec.
       */}
      <div className={cn("flex min-w-0 items-center gap-3", wide.pair)}>
        <SelectAll {...props} className={wide.select} />

        {/*
         * Hledání nejvýš 16 rem (roztažené bylo zbytečně velké).
         * Prohledává název, kategorii nebo cíl spoření a částku –
         * samostatný filtr kategorie proto není potřeba.
         */}
        <label
          className={cn(
            "group flex h-9 min-w-0 max-w-64 flex-1 items-center gap-2",
            "rounded-full bg-surface-subtle px-3",
            "transition-[background-color,box-shadow] hover:bg-surface-hover",
            "focus-within:ring-2 focus-within:ring-focus-ring",
            wide.search,
          )}
        >
          <Search
            size={15}
            aria-hidden="true"
            className="shrink-0 text-foreground-muted group-focus-within:text-primary"
          />

          <input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Transakce, kategorie, částka…"
            aria-label="Hledat podle názvu transakce, kategorie nebo částky"
            title="Hledá v názvu transakce, kategorii (i cíli spoření) a částce"
            className={cn(
              TEXT.caption,
              "min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-foreground-disabled",
            )}
          />

          {/* Vymazání hledání – uvnitř pole, takže nic neposune. */}
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              title="Vymazat hledání"
              aria-label="Vymazat hledání"
              className="-mr-1.5 flex size-6 shrink-0 items-center justify-center rounded-full text-foreground-muted transition-colors hover:bg-surface-active hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </label>
      </div>
    </div>
  );
}

function SelectionBar(props: ImportReviewToolbarProps) {
  const {
    selectedCount,
    selectedType,
    selectedTypeCounts,
    bulkCategories,
    savingsGoals,
    onClearSelection,
    onKeepSelectedType,
    onExcludeSelectedRows,
    onApplyCategoryToSelectedRows,
  } = props;

  const selectedLabel =
    selectedType === "expense"
      ? pluralize(selectedCount, "výdaj", "výdaje", "výdajů")
      : selectedType === "income"
        ? pluralize(selectedCount, "příjem", "příjmy", "příjmů")
        : pluralize(selectedCount, "transakce", "transakce", "transakcí");

  return (
    /*
     * Úzká lišta (mobil): počet s „Vybrat vše“ ... Zrušit výběr, pod tím
     * kategorie a vyřazení přes celou šířku. Od 36 rem v jednom řádku:
     * výběr | kategorie, vyřazení ... Zrušit výběr.
     */
    <div
      role="region"
      aria-label="Hromadná úprava vybraných transakcí"
      className="flex flex-wrap items-center gap-2"
    >
      {/*
       * Počet vybraných je zároveň „Vybrat vše“ – zaškrtávátko je na
       * stejném místě jako v řádku filtrů, takže výběr jde rozšířit
       * i při posouvání (na mobilu je lišta plovoucí).
       */}
      <SelectAll
        {...props}
        label={`Vybráno ${selectedCount} ${selectedLabel}`}
        className="text-primary hover:text-primary @xl/toolbar:border-r @xl/toolbar:border-border/40 @xl/toolbar:pr-3"
      />

      {/* Zrušení výběru vpravo – na mobilu v řádku s počtem. */}
      <button
        type="button"
        onClick={onClearSelection}
        className={cn(
          TEXT.caption,
          "font-bold ml-auto flex h-9 items-center gap-1 rounded-full px-3 transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring @xl/toolbar:order-last",
        )}
      >
        <X size={14} aria-hidden="true" />
        Zrušit výběr
      </button>

      {selectedType ? (
        // Stejná nabídka jako u řádku (kategorie a cíle spoření).
        <div className="w-full @xl/toolbar:w-64">
          <CategoryPicker
            value=""
            categories={bulkCategories}
            savingsGoals={savingsGoals}
            direction={selectedType}
            missing={false}
            disabled={false}
            placeholder={
              savingsGoals.length > 0
                ? "Přiřadit kategorii nebo cíl"
                : "Přiřadit kategorii"
            }
            onChange={onApplyCategoryToSelectedRows}
          />
        </div>
      ) : (
        /*
         * Kategorie patří buď výdajům, nebo příjmům. Místo pouhého
         * varování nabídne zúžit výběr na jeden typ jedním klikem.
         */
        <span
          className={cn(
            TEXT.caption,
            "flex w-full flex-wrap items-center gap-2 @xl/toolbar:w-auto",
          )}
        >
          Kategorii lze přiřadit jen jednomu typu:
          <Button
            variant="secondary"
            size="xs"
            onClick={() => onKeepSelectedType("expense")}
            className="w-auto rounded-full"
          >
            Jen výdaje ({selectedTypeCounts.expense})
          </Button>
          <Button
            variant="secondary"
            size="xs"
            onClick={() => onKeepSelectedType("income")}
            className="w-auto rounded-full"
          >
            Jen příjmy ({selectedTypeCounts.income})
          </Button>
        </span>
      )}

      <Button
        variant="secondary"
        size="xs"
        onClick={onExcludeSelectedRows}
        className="w-full rounded-full @xl/toolbar:w-auto"
      >
        Vyřadit z importu
      </Button>
    </div>
  );
}
