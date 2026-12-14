import {
  AlertCircle,
  ChevronDown,
  Filter,
  Search,
  WalletCards,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import InlinePicker from "@/components/ui/InlinePicker";
import OptionList from "@/components/ui/OptionList";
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
import { FilterChip } from "@/components/ui/FilterChip";

interface ImportReviewToolbarProps {
  fileName: string;
  summary: ImportReviewSummary;

  typeFilter: ReviewTypeFilter;
  statusFilter: ReviewStatusFilter;
  search: string;
  categoryFilter: string;
  categories: ImportReviewCategoryOption[];
  hasActiveFilters: boolean;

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
  onCategoryFilterChange: (value: string) => void;
  onResetFilters: () => void;

  // Zaškrtávátko „Vybrat vše zobrazené“ na začátku spodního řádku panelu.
  selectableVisibleCount: number;
  allVisibleSelected: boolean;
  someVisibleSelected: boolean;
  onToggleSelectVisible: () => void;
}

/**
 * Panel kontroly importu, který zůstává nahoře při posouvání:
 *
 * 1. Soubor, souhrn a hlavní akce (Zrušit / Dokončit import).
 *    Vedle nich zaškrtávátko „Vybrat vše“ (zobrazené řádky).
 * 2. Filtry – typ (přepínač) a stav (Bez kategorie / Možné duplicity
 *    / Vyřazené) jdou
 *    kombinovat, k nim hledání a kategorie. Když je něco vybrané,
 *    místo filtrů hromadné úpravy vybraných řádků.
 */
export function ImportReviewToolbar(props: ImportReviewToolbarProps) {
  const {
    fileName,
    summary,
    isPending,
    disableConfirm,
    selectedCount,
    onConfirm,
    onCancel,
    onSaveForLater,
  } = props;

  return (
    <section
      // Vedlejší tlačítka v panelu mají podklad panelu, ne stránky.
      className="
        [--button-secondary-bg:var(--surface)]
        sticky top-[calc(var(--page-header-offset,0px)+0.5rem)] z-30
        flex flex-col gap-3
        rounded-l-3xl @[90rem]/main:rounded-r-3xl
        bg-surface
        px-4 py-3
        shadow-md
      "
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary">
            <WalletCards size={18} aria-hidden="true" />
          </div>

          <div className="min-w-0">
            {/* Název souboru není nadpis – h1 je nadpis stránky (PageHeader). */}
            <p className="truncate text-sm font-bold leading-tight text-foreground">
              {fileName}
            </p>

            <p className="flex flex-wrap items-center gap-x-2 text-xs font-medium text-foreground-muted">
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

        <div className="flex flex-wrap items-center gap-2">
          {/*
           * Výběr všech zobrazených řádků je v horním řádku u akcí,
           * aby spodní řádek patřil jen filtrům / hromadným úpravám.
           */}
          <SelectAllCheckbox {...props} />

          <Button
            variant="ghost"
            onClick={onCancel}
            disabled={isPending}
            className="h-10 w-auto whitespace-nowrap rounded-full px-4 font-bold"
          >
            Zrušit import
          </Button>

          {/*
           * Kontrolu jde přerušit: úpravy se uloží a import čeká
           * v Rozpracovaných importech na stránce Import.
           */}
          <Button
            variant="secondary"
            onClick={onSaveForLater}
            disabled={isPending}
            title="Úpravy se uloží a import najdeš na stránce Import v Rozpracovaných importech."
            className="h-10 w-auto whitespace-nowrap rounded-full px-4 font-bold"
          >
            Dokončit později
          </Button>

          <Button
            variant="primary"
            onClick={onConfirm}
            disabled={disableConfirm}
            className="h-10 w-auto whitespace-nowrap rounded-full px-6 font-bold"
          >
            {isPending ? "Ukládám…" : "Dokončit import"}
          </Button>
        </div>
      </div>

      <hr className="border-border/40" />

      {/* Při výběru řádků nahradí filtry hromadné úpravy. */}
      {selectedCount > 0 ? (
        <SelectionBar {...props} />
      ) : (
        <FiltersBar {...props} />
      )}
    </section>
  );
}

function SelectAllCheckbox({
  selectableVisibleCount,
  allVisibleSelected,
  someVisibleSelected,
  onToggleSelectVisible,
}: ImportReviewToolbarProps) {
  return (
    <label
      title="Vybrat vše zobrazené"
      className={cn(
        "flex h-9 shrink-0 items-center gap-2 rounded-full pl-1 pr-2 text-xs font-bold text-foreground-muted",
        selectableVisibleCount === 0
          ? "cursor-not-allowed opacity-50"
          : "cursor-pointer hover:text-foreground",
      )}
    >
      <input
        type="checkbox"
        checked={allVisibleSelected}
        disabled={selectableVisibleCount === 0}
        ref={(element) => {
          // Část zobrazených vybraná: „pomlčka“ místo fajfky.
          if (element) {
            element.indeterminate = someVisibleSelected;
          }
        }}
        onChange={onToggleSelectVisible}
        className="size-4 cursor-pointer rounded accent-primary disabled:cursor-not-allowed"
      />
      Vybrat vše ({selectableVisibleCount})
    </label>
  );
}

function FiltersBar({
  summary,
  typeFilter,
  statusFilter,
  search,
  categoryFilter,
  categories,
  hasActiveFilters,
  savingsGoals,
  onTypeFilterChange,
  onStatusFilterToggle,
  onSearchChange,
  onCategoryFilterChange,
  onResetFilters,
}: ImportReviewToolbarProps) {
  const typeOptions: SegmentedOption<ReviewTypeFilter>[] = [
    { value: "all", label: "Vše" },
    { value: "expense", label: "Výdaje" },
    { value: "income", label: "Příjmy", tone: "success" },
    ...(savingsGoals.length > 0
      ? [{ value: "savings" as const, label: "Spoření" }]
      : []),
  ];

  const categoryFilterLabel =
    categories.find((category) => category.value === categoryFilter)?.label ??
    "Všechny kategorie";

  return (
    /*
     * Dvě skupiny, které se zalamují vcelku: vlevo typ a stav, vpravo
     * hledání, kategorie a „Zrušit filtry“. Když se vedle sebe nevejdou,
     * pravá skupina přejde celá na další řádek – nikdy se nepřekrývají.
     */
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {/* Typ řádku – vždy jedna volba. */}
        <SegmentedControl
          ariaLabel="Typ transakcí"
          options={typeOptions}
          value={typeFilter}
          onChange={onTypeFilterChange}
        />

        {/* Stav – zapíná se k libovolnému typu. */}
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

      {/*
       * Pravá skupina se uvnitř nezalamuje (jinak by neviditelné
       * „Zrušit filtry“ spadlo na vlastní prázdný řádek). Na úzké
       * obrazovce zabere celou šířku a zúží se hledání.
       */}
      <div className="ml-auto flex w-full min-w-0 items-center gap-2 sm:w-auto">
        <label
          className="
            group
            flex h-9 min-w-0 flex-1
            items-center gap-2
            rounded-full
            bg-surface-subtle
            px-3
            text-sm
            transition-[background-color,box-shadow]
            focus-within:ring-2
            focus-within:ring-focus-ring
            sm:w-52 sm:flex-none
          "
        >
          <Search
            size={15}
            aria-hidden="true"
            className="shrink-0 text-foreground-muted group-focus-within:text-primary"
          />

          <input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Hledat transakci…"
            aria-label="Hledat transakci"
            className="min-w-0 flex-1 bg-transparent font-medium text-foreground outline-none placeholder:text-foreground-disabled"
          />
        </label>

        <InlinePicker
          label="Filtr kategorie"
          renderTrigger={(triggerProps) => (
            <button
              {...triggerProps}
              type="button"
              aria-label={`Filtrovat podle kategorie: ${categoryFilterLabel}`}
              className={cn(
                "flex h-9 min-w-0 max-w-56 items-center gap-2 rounded-full px-3 text-sm font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                categoryFilter
                  ? "bg-primary-subtle text-primary"
                  : "bg-surface-subtle text-foreground hover:bg-surface-hover",
              )}
            >
              <Filter
                size={14}
                aria-hidden="true"
                className="shrink-0 opacity-70"
              />
              <span className="truncate">{categoryFilterLabel}</span>
              <ChevronDown
                size={14}
                aria-hidden="true"
                className="shrink-0 opacity-70"
              />
            </button>
          )}
        >
          {(close) => (
            <OptionList
              compact
              ariaLabel="Filtr kategorie"
              options={[
                { value: "", label: "Všechny kategorie" },
                ...categories.map((category) => ({
                  value: category.value,
                  label: category.label,
                })),
              ]}
              value={categoryFilter}
              onChange={(next) => {
                onCategoryFilterChange(next);
                close();
              }}
            />
          )}
        </InlinePicker>

        {/*
         * Tlačítko je v řádku pořád, bez aktivních filtrů jen neviditelné
         * (`invisible` drží místo). Kdyby se objevovalo, řádek by se při
         * prvním filtru zalomil a filtry by poskočily níž.
         */}
        <button
          type="button"
          onClick={onResetFilters}
          disabled={!hasActiveFilters}
          aria-hidden={!hasActiveFilters}
          tabIndex={hasActiveFilters ? undefined : -1}
          className={cn(
            "h-9 shrink-0 whitespace-nowrap rounded-full px-3 text-sm font-bold text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
            !hasActiveFilters && "invisible",
          )}
        >
          Zrušit filtry
        </button>
      </div>
    </div>
  );
}

function SelectionBar({
  selectedCount,
  selectedType,
  selectedTypeCounts,
  bulkCategories,
  savingsGoals,
  onClearSelection,
  onKeepSelectedType,
  onExcludeSelectedRows,
  onApplyCategoryToSelectedRows,
}: ImportReviewToolbarProps) {
  const selectedLabel =
    selectedType === "expense"
      ? pluralize(selectedCount, "výdaj", "výdaje", "výdajů")
      : selectedType === "income"
        ? pluralize(selectedCount, "příjem", "příjmy", "příjmů")
        : pluralize(selectedCount, "transakce", "transakce", "transakcí");

  return (
    <div
      role="region"
      aria-label="Hromadná úprava vybraných transakcí"
      className="flex flex-wrap items-center gap-2"
    >
      <span className="text-sm font-bold text-primary">
        Vybráno {selectedCount} {selectedLabel}
      </span>

      {selectedType ? (
        // Stejná nabídka jako u řádku (kategorie a cíle spoření).
        <div className="w-full sm:w-64">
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
        <span className="flex flex-wrap items-center gap-2 text-xs font-bold text-foreground-muted">
          Kategorii lze přiřadit jen jednomu typu:
          <Button
            variant="secondary"
            onClick={() => onKeepSelectedType("expense")}
            className="h-8 w-auto rounded-full px-3 text-xs"
          >
            Jen výdaje ({selectedTypeCounts.expense})
          </Button>
          <Button
            variant="secondary"
            onClick={() => onKeepSelectedType("income")}
            className="h-8 w-auto rounded-full px-3 text-xs"
          >
            Jen příjmy ({selectedTypeCounts.income})
          </Button>
        </span>
      )}

      <div className="ml-auto flex items-center gap-1">
        <Button
          variant="secondary"
          onClick={onExcludeSelectedRows}
          className="h-8 w-auto rounded-full px-3 text-xs"
        >
          Vyřadit z importu
        </Button>

        <button
          type="button"
          onClick={onClearSelection}
          className="flex h-8 items-center gap-1 rounded-full px-3 text-xs font-bold text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <X size={14} aria-hidden="true" />
          Zrušit výběr
        </button>
      </div>
    </div>
  );
}
