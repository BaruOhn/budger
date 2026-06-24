"use client";

import { useMemo, useState, useTransition, type ReactNode } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  CalendarDays,
  Check,
  ChevronDown,
  EyeOff,
  Filter,
  Plus,
  Repeat,
  Search,
  Tag,
  WalletCards,
  X,
  AlertCircle
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { confirmTransactionImport } from "../actions";

type TransactionType = "income" | "expense";
type RepeatValue = "none" | "weekly" | "monthly" | "yearly";
type ReviewFilter = "all" | "missing-category" | "income" | "expense" | "excluded";

type ImportReviewCategoryOption = {
  value: string;
  label: string;
  type: string;
};

type ImportReviewTagOption = {
  id: string;
  label: string;
};

type ImportReviewRepeatOption = {
  value: string;
  label: string;
};

type ImportReviewRow = {
  id: string;
  date: Date | string;
  amount: number;
  type: string;
  note: string | null;
  counterparty: string | null;
  variableSymbol: string | null;
  categoryId: string | null;
  tagIds: string[];
  repeat: string;
};

type ImportReviewData = {
  importBatch: {
    id: string;
    bankId: string;
    fileName: string;
    status: string;
    rows: ImportReviewRow[];
  };
  options: {
    categories: ImportReviewCategoryOption[];
    tags: ImportReviewTagOption[];
    repeats: ImportReviewRepeatOption[];
  };
};

type EditableImportRow = {
  id: string;
  date: string;
  amount: string;
  type: TransactionType;
  note: string;
  categoryId: string;
  tagIds: string[];
  repeat: RepeatValue;
  included: boolean;
};

const PAGE_SIZE = 25;

export default function ImportReviewClientPage({
  walletId,
  data,
}: {
  walletId: string;
  data: ImportReviewData;
}) {
  const [isPending, startTransition] = useTransition();

  const [rows, setRows] = useState<EditableImportRow[]>(() =>
    data.importBatch.rows.map((row) => ({
      id: row.id,
      date: toDateInputValue(row.date),
      amount: String(Math.abs(row.amount)),
      type: row.type === "income" ? "income" : "expense",
      note: row.note ?? row.counterparty ?? "",
      categoryId: row.categoryId ?? "",
      tagIds: row.tagIds ?? [],
      repeat: isRepeatValue(row.repeat) ? row.repeat : "none",
      included: true,
    }))
  );

  const [activeFilter, setActiveFilter] = useState<ReviewFilter>("all");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);

  const categoryById = useMemo(() => {
    return new Map(data.options.categories.map((category) => [category.value, category]));
  }, [data.options.categories]);

  const includedRows = useMemo(
    () => rows.filter((row) => row.included),
    [rows]
  );

  const summary = useMemo(() => {
    const income = includedRows
      .filter((row) => row.type === "income")
      .reduce((sum, row) => sum + parseAmount(row.amount), 0);

    const expenses = includedRows
      .filter((row) => row.type === "expense")
      .reduce((sum, row) => sum + parseAmount(row.amount), 0);

    const missingCategories = includedRows.filter((row) => !row.categoryId).length;

    return {
      totalRows: rows.length,
      includedRows: includedRows.length,
      skippedRows: rows.length - includedRows.length,
      income,
      expenses,
      missingCategories,
      expenseRows: includedRows.filter((row) => row.type === "expense").length,
      incomeRows: includedRows.filter((row) => row.type === "income").length,
    };
  }, [rows, includedRows]);

  const filteredRows = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return rows.filter((row) => {
      const category = categoryById.get(row.categoryId);
      const searchableText = `${row.note} ${category?.label ?? ""} ${row.amount}`.toLowerCase();

      if (activeFilter === "missing-category" && (!row.included || row.categoryId)) {
        return false;
      }

      if (activeFilter === "income" && (!row.included || row.type !== "income")) {
        return false;
      }

      if (activeFilter === "expense" && (!row.included || row.type !== "expense")) {
        return false;
      }

      if (activeFilter === "excluded" && row.included) {
        return false;
      }

      if (categoryFilter && row.categoryId !== categoryFilter) {
        return false;
      }

      if (normalizedSearch && !searchableText.includes(normalizedSearch)) {
        return false;
      }

      return true;
    });
  }, [rows, activeFilter, search, categoryFilter, categoryById]);

  const visibleRows = filteredRows.slice(0, visibleCount);
  const hasMoreRows = filteredRows.length > visibleRows.length;

  const selectedRows = useMemo(
    () => rows.filter((row) => selectedRowIds.includes(row.id) && row.included),
    [rows, selectedRowIds]
  );

  const selectedType = useMemo<TransactionType | null>(() => {
    const types = Array.from(new Set(selectedRows.map((row) => row.type)));

    return types.length === 1 ? types[0] : null;
  }, [selectedRows]);

  const bulkCategories = useMemo(() => {
    if (!selectedType) return [];

    return data.options.categories.filter(
      (category) => category.type === selectedType
    );
  }, [data.options.categories, selectedType]);

  const updateRow = <K extends keyof EditableImportRow>(
    rowId: string,
    key: K,
    value: EditableImportRow[K]
  ) => {
    setRows((currentRows) =>
      currentRows.map((row) =>
        row.id === rowId ? { ...row, [key]: value } : row
      )
    );
  };

  const toggleTag = (rowId: string, tagId: string) => {
    setRows((currentRows) =>
      currentRows.map((row) => {
        if (row.id !== rowId) return row;

        return {
          ...row,
          tagIds: row.tagIds.includes(tagId)
            ? row.tagIds.filter((id) => id !== tagId)
            : [...row.tagIds, tagId],
        };
      })
    );
  };

  const toggleRowSelection = (rowId: string) => {
    const row = rows.find((row) => row.id === rowId);

    if (!row || !row.included) {
      return;
    }

    setSelectedRowIds((currentIds) =>
      currentIds.includes(rowId)
        ? currentIds.filter((id) => id !== rowId)
        : [...currentIds, rowId]
    );
  };

  const clearSelection = () => {
    setSelectedRowIds([]);
  };

  const selectVisibleRows = () => {
    setSelectedRowIds(
      visibleRows
        .filter((row) => row.included)
        .map((row) => row.id)
    );
  };

  const toggleIncluded = (rowId: string) => {
    setRows((currentRows) =>
      currentRows.map((row) =>
        row.id === rowId ? { ...row, included: !row.included } : row
      )
    );

    setSelectedRowIds((currentIds) =>
      currentIds.filter((id) => id !== rowId)
    );
  };

  const applyCategoryToSelectedRows = (categoryId: string) => {
    if (!categoryId || !selectedType) {
      return;
    }

    const selectedCategory = data.options.categories.find(
      (category) => category.value === categoryId
    );

    if (!selectedCategory || selectedCategory.type !== selectedType) {
      return;
    }

    setRows((currentRows) =>
      currentRows.map((row) =>
        selectedRowIds.includes(row.id) &&
          row.included &&
          row.type === selectedType
          ? { ...row, categoryId }
          : row
      )
    );

    clearSelection();
  };

  const resetVisibleRows = () => setVisibleCount(PAGE_SIZE);

  const resetFilters = () => {
    setActiveFilter("all");
    setSearch("");
    setCategoryFilter("");
    resetVisibleRows();
  };

  const handleFilterChange = (filter: ReviewFilter) => {
    setActiveFilter(filter);
    resetVisibleRows();
  };

  const handleConfirm = () => {
    if (includedRows.length === 0) {
      alert("Vyberte alespoň jednu transakci k uložení.");
      return;
    }

    if (summary.missingCategories > 0) {
      alert("Všechny ukládané transakce musí mít vybranou kategorii.");
      return;
    }

    const payload = includedRows.map((row) => ({
      id: row.id,
      amount: parseAmount(row.amount),
      type: row.type,
      date: row.date,
      note: row.note || undefined,
      categoryId: row.categoryId,
      tagIds: row.tagIds,
      repeat: row.repeat,
    }));

    startTransition(() => {
      confirmTransactionImport(walletId, data.importBatch.id, payload);
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <ImportReviewToolbar
        fileName={data.importBatch.fileName}
        summary={summary}
        visibleCount={visibleRows.length}
        filteredCount={filteredRows.length}
        activeFilter={activeFilter}
        search={search}
        categoryFilter={categoryFilter}
        categories={data.options.categories}
        isPending={isPending}
        disableConfirm={
          isPending || includedRows.length === 0 || summary.missingCategories > 0
        }

        selectedCount={selectedRows.length}
        selectedType={selectedType}
        bulkCategories={bulkCategories}
        onSelectVisibleRows={selectVisibleRows}
        onClearSelection={clearSelection}
        onApplyCategoryToSelectedRows={applyCategoryToSelectedRows}

        onConfirm={handleConfirm}
        onFilterChange={handleFilterChange}
        onSearchChange={(value) => {
          setSearch(value);
          resetVisibleRows();
        }}
        onCategoryFilterChange={(value) => {
          setCategoryFilter(value);
          resetVisibleRows();
        }}
        onResetFilters={resetFilters}
      />

      <div className="flex flex-col gap-3">
        {visibleRows.map((row) => (
          <ImportTransactionCard
            key={row.id}
            row={row}
            selected={selectedRowIds.includes(row.id)}
            categories={data.options.categories}
            tags={data.options.tags}
            repeats={data.options.repeats}
            updateRow={updateRow}
            toggleTag={toggleTag}
            onToggleSelected={() => toggleRowSelection(row.id)}
            onToggleIncluded={() => toggleIncluded(row.id)}
          />
        ))}
      </div>

      {filteredRows.length === 0 && (
        <div className="rounded-3xl bg-surface/50 p-12 text-center shadow-sm">
          <p className="text-xl font-bold text-foreground">
            Žádné transakce neodpovídají filtrům.
          </p>
          <p className="mt-2 text-sm text-foreground-muted">
            Zkuste zrušit hledání, změnit kategorii nebo resetovat filtry.
          </p>
        </div>
      )}

      {hasMoreRows && (
        <div className="flex justify-center pb-8 pt-4">
          <Button
            variant="outline"
            onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
            className="h-10 rounded-full px-8 text-sm font-bold shadow-sm"
          >
            Načíst dalších {Math.min(PAGE_SIZE, filteredRows.length - visibleRows.length)}
          </Button>
        </div>
      )}
    </div>
  );
}

function ImportReviewToolbar({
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
  onSelectVisibleRows,
  onClearSelection,
  onApplyCategoryToSelectedRows,

  onConfirm,
  onFilterChange,
  onSearchChange,
  onCategoryFilterChange,
  onResetFilters,
}: {
  fileName: string;
  summary: any;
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
  onSelectVisibleRows: () => void;
  onClearSelection: () => void;
  onApplyCategoryToSelectedRows: (categoryId: string) => void;

  onConfirm: () => void;
  onFilterChange: (filter: ReviewFilter) => void;
  onSearchChange: (value: string) => void;
  onCategoryFilterChange: (value: string) => void;
  onResetFilters: () => void;
}) {
  return (
    <section className="sticky top-2 z-30 flex flex-col gap-3 rounded-2xl bg-surface/85 px-4 py-3 shadow-md backdrop-blur-xl border border-surface/50">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Left side: Title & Stats */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/20 text-primary">
            <WalletCards size={18} />
          </div>
          <div>
            <h1 className="text-sm font-bold text-foreground leading-tight">
              {fileName}
            </h1>
            <p className="text-xs font-medium text-foreground-muted">
              Import: {summary.includedRows}/{summary.totalRows} transakcí • Saldo: {formatCurrency(summary.income - summary.expenses)}
            </p>
          </div>
        </div>

        {/* Right side: Actions */}
        <div className="flex items-center gap-3">
          {summary.missingCategories > 0 && (
            <span className="flex items-center gap-1.5 rounded-full bg-warning/15 px-3 py-1.5 text-xs font-bold text-warning">
              <AlertCircle size={14} />
              Chybí {summary.missingCategories} {summary.missingCategories === 1 ? 'kategorie' : summary.missingCategories >= 2 && summary.missingCategories <= 4 ? 'kategorie' : 'kategorií'}
            </span>
          )}
          <Button
            variant="primary"
            onClick={onConfirm}
            disabled={disableConfirm}
            className="h-10 rounded-full px-6 font-bold shadow-sm transition-transform active:scale-95"
          >
            {isPending ? "Ukládám…" : "Dokončit import"}
          </Button>
        </div>
      </div>

      <hr className="border-border/40" />

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          onClick={onSelectVisibleRows}
          disabled={visibleCount === 0}
          className="h-8 rounded-full px-3 text-xs font-bold"
        >
          Vybrat zobrazené ({visibleCount}/{filteredCount})
        </Button>

        {selectedCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-primary/10 px-3 py-2">
            <span className="text-xs font-bold">
              Vybráno {selectedCount}
            </span>

            {selectedType ? (
              <select
                value=""
                onChange={(event) =>
                  onApplyCategoryToSelectedRows(event.target.value)
                }
                className="h-8 rounded-md bg-surface px-2 text-xs font-bold text-foreground outline-none"
              >
                <option value="">Přiřadit kategorii</option>
                {bulkCategories.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-xs font-bold text-warning">
                Vyberte pouze příjmy nebo pouze výdaje.
              </span>
            )}

            <button
              type="button"
              onClick={onClearSelection}
              className="rounded-full px-2 py-1 text-xs font-bold text-foreground-muted hover:bg-surface-hover hover:text-foreground"
            >
              Zrušit výběr
            </button>
          </div>
        )}
      </div>

      {/* Filters Row */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex overflow-x-auto hide-scrollbar gap-1.5 pb-1 md:pb-0">
          <FilterChip label="Vše" active={activeFilter === "all"} onClick={() => onFilterChange("all")} count={summary.totalRows} />
          <FilterChip label="Bez kategorie" active={activeFilter === "missing-category"} onClick={() => onFilterChange("missing-category")} count={summary.missingCategories} tone={summary.missingCategories > 0 ? "warning" : "default"} />
          <FilterChip label="Výdaje" active={activeFilter === "expense"} onClick={() => onFilterChange("expense")} count={summary.expenseRows} tone="expense" />
          <FilterChip label="Příjmy" active={activeFilter === "income"} onClick={() => onFilterChange("income")} count={summary.incomeRows} tone="income" />
          <FilterChip label="Vyřazené" active={activeFilter === "excluded"} onClick={() => onFilterChange("excluded")} count={summary.skippedRows} />
        </div>

        <div className="ml-auto flex min-w-0 flex-1 flex-wrap justify-end gap-2">
          <label className="group flex h-9 w-full md:max-w-55 items-center gap-2 rounded-full bg-surface-hover px-3 text-sm transition-colors focus-within:bg-surface focus-within:ring-2 focus-within:ring-primary/20">
            <Search size={15} className="shrink-0 text-foreground-muted group-focus-within:text-primary" />
            <input
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Hledat transakci..."
              className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-foreground/40 text-foreground font-medium"
            />
            {search && (
              <button type="button" onClick={() => onSearchChange("")} className="text-foreground-muted hover:text-foreground">
                <X size={15} />
              </button>
            )}
          </label>

          <label className="relative flex h-9 items-center rounded-full bg-surface-hover px-3 text-sm transition-colors focus-within:ring-2 focus-within:ring-primary/20">
            <Filter size={14} className="mr-2 shrink-0 text-foreground-muted" />
            <select
              value={categoryFilter}
              onChange={(event) => onCategoryFilterChange(event.target.value)}
              className="min-w-0 appearance-none bg-transparent pr-6 outline-none font-medium text-foreground"
            >
              <option value="">Kategorie (Vše)</option>
              {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
            <ChevronDown size={14} className="pointer-events-none absolute right-3 text-foreground-muted" />
          </label>
        </div>
      </div>
    </section>
  );
}

function ImportTransactionCard({
  row,
  selected,
  categories,
  tags,
  repeats,
  updateRow,
  toggleTag,
  onToggleSelected,
  onToggleIncluded,
}: {
  row: EditableImportRow;
  selected: boolean;
  categories: ImportReviewCategoryOption[];
  tags: ImportReviewTagOption[];
  repeats: ImportReviewRepeatOption[];
  updateRow: <K extends keyof EditableImportRow>(
    rowId: string,
    key: K,
    value: EditableImportRow[K]
  ) => void;
  toggleTag: (rowId: string, tagId: string) => void;
  onToggleSelected: () => void;
  onToggleIncluded: () => void;
}) {
  const visibleCategories = categories.filter((category) => category.type === row.type);
  const isMissingCategory = row.included && !row.categoryId;

  return (
    <article
      className={cn(
        "group flex flex-col md:flex-row md:items-center gap-4 rounded-2xl bg-surface px-4 py-3 shadow-sm transition-all hover:shadow-md border border-transparent",
        row.included ? "hover:border-border/50" : "bg-surface/40 opacity-60 grayscale-[0.5]",
        isMissingCategory && "border-warning/30 bg-warning/5"
      )}
    >
      {/* 1. Selection & Toggle Status (Left Anchor) */}
      <div className="flex items-center gap-3 shrink-0">
        <input
          type="checkbox"
          checked={selected}
          disabled={!row.included}
          onChange={onToggleSelected}
          className="h-4 w-4 cursor-pointer rounded border-border accent-primary disabled:cursor-not-allowed disabled:opacity-40"
          title="Vybrat pro hromadnou úpravu"
        />

        <button
          type="button"
          onClick={onToggleIncluded}
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors",
            row.included
              ? "bg-primary/10 text-primary hover:bg-primary/20"
              : "bg-surface-hover text-foreground-muted hover:bg-surface-hover/80 hover:text-foreground"
          )}
          title={row.included ? "Vyřadit z importu" : "Vrátit do importu"}
        >
          {row.included ? <Check size={20} /> : <EyeOff size={20} />}
        </button>
      </div>

      {/* 2. Main Content: Note & Date */}
      <div className="flex-1 min-w-0 flex flex-col justify-center">
        <input
          value={row.note}
          onChange={(event) => updateRow(row.id, "note", event.target.value)}
          disabled={!row.included}
          placeholder="Bez poznámky"
          className="w-full truncate bg-transparent px-1 py-0.5 -ml-1 text-base font-bold text-foreground outline-none transition-colors placeholder:text-foreground/30 hover:bg-surface-hover focus:bg-surface-hover rounded-md disabled:cursor-not-allowed"
        />
        <div className="flex items-center gap-3 mt-1 px-1 text-xs text-foreground-muted">
          <label className="flex items-center gap-1.5 cursor-pointer hover:text-foreground transition-colors">
            <CalendarDays size={13} />
            <input
              type="date"
              value={row.date}
              disabled={!row.included}
              onChange={(event) => updateRow(row.id, "date", event.target.value)}
              className="bg-transparent font-medium outline-none disabled:cursor-not-allowed cursor-pointer"
            />
          </label>
          <RepeatPicker value={row.repeat} repeats={repeats} disabled={!row.included} onChange={(value) => updateRow(row.id, "repeat", value)} />
        </div>
      </div>

      {/* 3. Organization: Category & Tags */}
      <div className="w-full md:w-60 shrink-0 flex flex-col justify-center gap-2">
        <CategoryPicker
          value={row.categoryId}
          categories={visibleCategories}
          missing={isMissingCategory}
          disabled={!row.included}
          onChange={(value) => updateRow(row.id, "categoryId", value)}
        />
        <CompactTagPicker selectedTagIds={row.tagIds} tags={tags} disabled={!row.included} onToggle={(tagId) => toggleTag(row.id, tagId)} />
      </div>

      {/* 4. Amount & Type (Right Anchor) */}
      <div className="w-full md:w-40 shrink-0 flex flex-col md:items-end justify-center">
        <AmountEditor
          value={row.amount}
          type={row.type}
          disabled={!row.included}
          onAmountChange={(value) => updateRow(row.id, "amount", value)}
          onTypeChange={(type) => {
            updateRow(row.id, "type", type);
            updateRow(row.id, "categoryId", "");
          }}
        />
      </div>
    </article>
  );
}

function AmountEditor({
  value,
  type,
  disabled,
  onAmountChange,
  onTypeChange,
}: {
  value: string;
  type: TransactionType;
  disabled: boolean;
  onAmountChange: (value: string) => void;
  onTypeChange: (type: TransactionType) => void;
}) {
  const isExpense = type === "expense";

  return (
    <div className="flex flex-col md:items-end gap-1">
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onTypeChange(isExpense ? "income" : "expense")}
          className={cn(
            "flex h-6 w-6 items-center justify-center rounded-full text-lg font-bold transition-colors disabled:cursor-not-allowed",
            isExpense ? "text-error hover:bg-error/10" : "text-success hover:bg-success/10"
          )}
          title="Změnit typ transakce"
        >
          {isExpense ? "−" : "+"}
        </button>
        <input
          value={value}
          disabled={disabled}
          onChange={(event) => onAmountChange(event.target.value)}
          inputMode="decimal"
          className={cn(
            "w-20 bg-transparent text-right text-xl font-black outline-none transition-colors hover:bg-surface-hover focus:bg-surface-hover rounded px-1 -mr-1 disabled:cursor-not-allowed",
            isExpense ? "text-error" : "text-success"
          )}
        />
        <span className={cn("text-sm font-bold ml-1", isExpense ? "text-error/70" : "text-success/70")}>
          Kč
        </span>
      </div>
    </div>
  );
}

function CategoryPicker({
  value,
  categories,
  missing,
  disabled,
  onChange,
}: {
  value: string;
  categories: ImportReviewCategoryOption[];
  missing: boolean;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <label
      className={cn(
        "relative flex h-8 items-center rounded-md px-2.5 text-xs font-bold transition-colors border",
        missing
          ? "bg-warning/10 text-warning border-warning/30 hover:bg-warning/20"
          : "bg-surface-hover text-foreground border-transparent hover:bg-surface-hover/80"
      )}
    >
      <Tag size={12} className={cn("mr-2 shrink-0", missing ? "opacity-100" : "opacity-50")} />
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className="w-full appearance-none bg-transparent pr-6 outline-none disabled:cursor-not-allowed cursor-pointer"
      >
        <option value="">{missing ? "Vyberte kategorii!" : "Bez kategorie"}</option>
        {categories.map((category) => (
          <option key={category.value} value={category.value}>
            {category.label}
          </option>
        ))}
      </select>
      <ChevronDown size={12} className="pointer-events-none absolute right-2.5 opacity-50" />
    </label>
  );
}

function CompactTagPicker({
  selectedTagIds,
  tags,
  disabled,
  onToggle,
}: {
  selectedTagIds: string[];
  tags: ImportReviewTagOption[];
  disabled: boolean;
  onToggle: (tagId: string) => void;
}) {
  if (tags.length === 0) return null;

  const selectedTags = tags.filter((tag) => selectedTagIds.includes(tag.id));
  const unselectedTags = tags.filter((tag) => !selectedTagIds.includes(tag.id));

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
      {selectedTags.map((tag) => (
        <button
          key={tag.id}
          type="button"
          disabled={disabled}
          onClick={() => onToggle(tag.id)}
          className="group flex h-6 items-center gap-1 rounded-md bg-accent/10 pl-2 pr-1.5 text-[11px] font-bold text-accent transition hover:bg-accent/20 disabled:cursor-not-allowed"
          title="Odebrat štítek"
        >
          {tag.label}
          <X size={10} className="opacity-50 group-hover:opacity-100" />
        </button>
      ))}

      {unselectedTags.length > 0 && (
        <label className="relative inline-flex h-6 items-center rounded-md bg-surface-hover px-2 text-[11px] font-bold text-foreground-muted hover:text-foreground transition-colors cursor-pointer">
          <Plus size={10} className="mr-1 shrink-0" />
          <select
            value=""
            disabled={disabled}
            onChange={(event) => {
              if (event.target.value) onToggle(event.target.value);
            }}
            className="w-12.5 appearance-none bg-transparent pr-4 outline-none disabled:cursor-not-allowed cursor-pointer"
          >
            <option value="">Štítek</option>
            {unselectedTags.map((tag) => (
              <option key={tag.id} value={tag.id}>
                {tag.label}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}

function RepeatPicker({
  value,
  repeats,
  disabled,
  onChange,
}: {
  value: RepeatValue;
  repeats: ImportReviewRepeatOption[];
  disabled: boolean;
  onChange: (value: RepeatValue) => void;
}) {
  if (value === "none") {
    return (
      <label className="flex items-center gap-1 text-foreground-muted/60 hover:text-foreground transition-colors cursor-pointer">
        <Repeat size={12} />
        <select
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value as RepeatValue)}
          className="appearance-none bg-transparent outline-none disabled:cursor-not-allowed cursor-pointer"
        >
          {repeats.map((repeat) => <option key={repeat.value} value={repeat.value}>{repeat.label}</option>)}
        </select>
      </label>
    );
  }

  return (
    <label className="flex items-center gap-1 rounded-sm bg-accent/10 px-1.5 py-0.5 text-accent font-bold transition-colors cursor-pointer">
      <Repeat size={12} />
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as RepeatValue)}
        className="appearance-none bg-transparent outline-none disabled:cursor-not-allowed cursor-pointer"
      >
        {repeats.map((repeat) => (
          <option key={repeat.value} value={repeat.value}>
            {repeat.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function FilterChip({
  label,
  count,
  active,
  onClick,
  tone = "default",
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
  tone?: "default" | "warning" | "expense" | "income";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold transition-colors",
        active && "bg-foreground text-background shadow-sm",
        !active && tone === "warning" && "bg-warning/10 text-warning hover:bg-warning/20",
        !active && tone === "expense" && "bg-error/10 text-error hover:bg-error/20",
        !active && tone === "income" && "bg-success/10 text-success hover:bg-success/20",
        !active && tone === "default" && "bg-surface-hover text-foreground-muted hover:bg-surface-hover/80 hover:text-foreground"
      )}
    >
      {label} <span className="ml-1 opacity-60 text-[10px]">{count}</span>
    </button>
  );
}

function toDateInputValue(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().split("T")[0];
}

function parseAmount(value: string): number {
  const parsed = Number(value.replace(",", "."));
  if (Number.isNaN(parsed)) return 0;
  return Math.abs(parsed);
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("cs-CZ", {
    style: "currency",
    currency: "CZK",
    maximumFractionDigits: 2,
  }).format(value);
}

function isRepeatValue(value: string): value is RepeatValue {
  return value === "none" || value === "weekly" || value === "monthly" || value === "yearly";
}