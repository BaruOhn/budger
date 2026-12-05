import {
  AlertCircle,
  ChevronDown,
  Filter,
  Search,
  WalletCards,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import type {
  ImportReviewCategoryOption,
  ImportReviewSavingsGoalOption,
  ImportReviewSummary,
  TransactionType,
  ReviewFilter,
} from "../types";
import { FilterChip } from "./FilterChip";
import { SavingsGoalOptions } from "./SavingsGoalOptions";

interface ImportReviewToolbarProps {
  fileName: string;
  summary: ImportReviewSummary;

  visibleCount: number;
  filteredCount: number;

  activeFilter: ReviewFilter;
  search: string;
  categoryFilter: string;
  categories: ImportReviewCategoryOption[];

  isPending: boolean;
  disableConfirm: boolean;

  selectedCount: number;
  selectedType: TransactionType | null;
  bulkCategories: ImportReviewCategoryOption[];
  savingsGoals: ImportReviewSavingsGoalOption[];

  onSelectVisibleRows: () => void;
  onClearSelection: () => void;
  onApplyCategoryToSelectedRows: (categoryId: string) => void;

  onConfirm: () => void;
  onCancel: () => void;
  onFilterChange: (filter: ReviewFilter) => void;
  onSearchChange: (value: string) => void;
  onCategoryFilterChange: (value: string) => void;
}

export function ImportReviewToolbar({
  fileName,
  summary,

  visibleCount,
  filteredCount,

  activeFilter,
  search,
  categoryFilter,
  categories,

  isPending,
  disableConfirm,

  selectedCount,
  selectedType,
  bulkCategories,
  savingsGoals,

  onSelectVisibleRows,
  onClearSelection,
  onApplyCategoryToSelectedRows,

  onConfirm,
  onCancel,
  onFilterChange,
  onSearchChange,
  onCategoryFilterChange,
}: ImportReviewToolbarProps) {
  return (
    <section
      className="
        sticky top-2 z-30
        flex flex-col gap-3
        rounded-l-3xl
        bg-surface
        px-4 py-3
        shadow-md
      "
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="
              flex h-10 w-10
              items-center justify-center
              rounded-full
              bg-primary/20
              text-primary
            "
          >
            <WalletCards size={18} />
          </div>

          <div>
            {/* Název souboru není nadpis – h1 je nadpis stránky (PageHeader). */}
            <p
              className="
                text-sm font-bold
                leading-tight
                text-foreground
              "
            >
              {fileName}
            </p>

            <p
              className="
                text-xs font-medium
                text-foreground-muted
              "
            >
              Import: {summary.includedRows}/{summary.totalRows} transakcí
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {summary.missingCategories > 0 && (
            <span
              className="
                flex items-center gap-1.5
                rounded-full
                bg-warning/15
                px-3 py-1.5
                text-xs font-bold
                text-warning
              "
            >
              <AlertCircle size={14} />
              Chybí {summary.missingCategories}{" "}
              {getCategoryCountLabel(summary.missingCategories)}
            </span>
          )}

          <Button
            variant="ghost"
            onClick={onCancel}
            disabled={isPending}
            className="h-10 w-auto whitespace-nowrap rounded-full px-4 font-bold"
          >
            Zrušit import
          </Button>

          <Button
            variant="primary"
            onClick={onConfirm}
            disabled={disableConfirm}
            className="
              h-10 rounded-full
              px-6 font-bold
              shadow-sm
              transition-transform
              active:scale-95
            "
          >
            {isPending ? "Ukládám…" : "Dokončit import"}
          </Button>
        </div>
      </div>

      <hr className="border-border/40" />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          onClick={onSelectVisibleRows}
          disabled={visibleCount === 0}
          className="
            h-8 rounded-full
            px-3
            text-xs font-bold
          "
        >
          Vybrat zobrazené ({visibleCount}/{filteredCount})
        </Button>

        {selectedCount > 0 && (
          <div
            className="
              flex flex-wrap
              items-center gap-2
              rounded-3xl
              bg-primary/10
              px-3 py-2
            "
          >
            <span className="text-xs font-bold">Vybráno {selectedCount}</span>

            {selectedType ? (
              <select
                value=""
                onChange={(event) =>
                  onApplyCategoryToSelectedRows(event.target.value)
                }
                className="
                  h-8
                  rounded-3xl
                  bg-surface
                  px-2
                  text-xs font-bold
                  text-foreground
                  outline-none
                "
              >
                <option value="">
                  {savingsGoals.length > 0
                    ? "Přiřadit kategorii nebo cíl"
                    : "Přiřadit kategorii"}
                </option>

                {bulkCategories.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}

                <SavingsGoalOptions
                  goals={savingsGoals}
                  direction={selectedType}
                />
              </select>
            ) : (
              <span
                className="
                  text-xs font-bold
                  text-warning
                "
              >
                <AlertCircle size={14} className="mr-1" />
                Pro hromadné přiřazení kategorie vyber pouze příjmy nebo pouze
                výdaje.
              </span>
            )}

            <button
              type="button"
              onClick={onClearSelection}
              className="
                rounded-full
                px-2 py-1
                text-xs font-bold
                text-foreground-muted
                hover:bg-surface-hover
                hover:text-foreground
              "
            >
              Zrušit výběr
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div
          className="
            hide-scrollbar
            flex gap-1.5
            overflow-x-auto
            pb-1
            md:pb-0
          "
        >
          <FilterChip
            label="Vše"
            active={activeFilter === "all"}
            onClick={() => onFilterChange("all")}
            count={summary.totalRows}
          />

          <FilterChip
            label="Bez kategorie"
            active={activeFilter === "missing-category"}
            onClick={() => onFilterChange("missing-category")}
            count={summary.missingCategories}
            tone={summary.missingCategories > 0 ? "warning" : "default"}
          />

          <FilterChip
            label="Výdaje"
            active={activeFilter === "expense"}
            onClick={() => onFilterChange("expense")}
            count={summary.expenseRows}
          />

          <FilterChip
            label="Příjmy"
            active={activeFilter === "income"}
            onClick={() => onFilterChange("income")}
            count={summary.incomeRows}
            tone="income"
          />

          {savingsGoals.length > 0 && (
            <FilterChip
              label="Spoření"
              active={activeFilter === "savings"}
              onClick={() => onFilterChange("savings")}
              count={summary.savingsRows}
            />
          )}

          <FilterChip
            label="Vyřazené"
            active={activeFilter === "excluded"}
            onClick={() => onFilterChange("excluded")}
            count={summary.skippedRows}
          />
        </div>

        <div
          className="
            ml-auto
            flex min-w-0 flex-1
            flex-wrap justify-end
            gap-2
          "
        >
          <label
            className="
              group
              flex h-9 w-full
              items-center gap-2
              rounded-full
              bg-surface-subtle
              px-3
              text-sm
              transition-[background-color,box-shadow]
              focus-within:bg-surface
              focus-within:ring-4
              focus-within:ring-focus-ring/20
              md:max-w-55
            "
          >
            <Search
              size={15}
              className="
                shrink-0
                text-foreground-muted
                group-focus-within:text-primary
              "
            />

            <input
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Hledat transakci..."
              aria-label="Hledat transakci"
              className="
                min-w-0 flex-1
                bg-transparent
                font-medium
                text-foreground
                outline-none
                placeholder:text-foreground-disabled
              "
            />
          </label>

          <label
            className="
              relative
              flex h-9 items-center
              rounded-full
              bg-surface-hover
              px-3
              text-sm
              transition-colors
              focus-within:ring-2
              focus-within:ring-primary/20
            "
          >
            <Filter
              size={14}
              className="
                mr-2 shrink-0
                text-foreground-muted
              "
            />

            <select
              value={categoryFilter}
              onChange={(event) => onCategoryFilterChange(event.target.value)}
              aria-label="Filtrovat podle kategorie"
              className="
                min-w-0
                appearance-none
                bg-transparent
                pr-6
                font-medium
                text-foreground
                outline-none
              "
            >
              <option value="">Kategorie (Vše)</option>

              {categories.map((category) => (
                <option key={category.value} value={category.value}>
                  {category.label}
                </option>
              ))}
            </select>

            <ChevronDown
              size={14}
              className="
                pointer-events-none
                absolute right-3
                text-foreground-muted
              "
            />
          </label>
        </div>
      </div>
    </section>
  );
}

function getCategoryCountLabel(count: number): string {
  if (count === 1) {
    return "kategorie";
  }

  if (count >= 2 && count <= 4) {
    return "kategorie";
  }

  return "kategorií";
}
