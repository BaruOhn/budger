"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useDialog } from "@/components/modals/DialogProvider";
import { parseAmountInput } from "@/lib/amount";
import {
  cancelTransactionImport,
  confirmTransactionImport,
  saveTransactionImportDraft,
} from "../actions";
import type {
  EditableImportRow,
  ImportReviewCategoryOption,
  ImportReviewData,
  ImportReviewSummary,
  TransactionType,
  ReviewStatusFilter,
  ReviewTypeFilter,
  UpdateEditableImportRow,
} from "../types";
import {
  buildConfirmRowPayload,
  createEditableImportRow,
  parsePickerValue,
} from "../utils/importReview";
import { PAGE_SIZE } from "../../constants";
import { matchesSearchText } from "../../searchTransactions";
import { validateConfirmTransactionImportRows } from "../validation";

interface UseImportReviewParams {
  walletId: string;
  data: ImportReviewData;
}

export function useImportReview({ walletId, data }: UseImportReviewParams) {
  const [isPending, startTransition] = useTransition();

  const router = useRouter();

  const dialog = useDialog();

  const [rows, setRows] = useState<EditableImportRow[]>(() =>
    data.importBatch.rows.map(createEditableImportRow),
  );

  const [typeFilter, setTypeFilter] = useState<ReviewTypeFilter>("all");

  const [statusFilter, setStatusFilter] = useState<ReviewStatusFilter>("all");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);

  const categoryById = useMemo(
    () =>
      new Map(
        data.options.categories.map((category) => [category.value, category]),
      ),
    [data.options.categories],
  );

  const savingsGoalById = useMemo(
    () => new Map(data.options.savingsGoals.map((goal) => [goal.value, goal])),
    [data.options.savingsGoals],
  );

  const includedRows = useMemo(
    () => rows.filter((row) => row.included),
    [rows],
  );

  const summary = useMemo<ImportReviewSummary>(() => {
    let income = 0;
    let expenses = 0;
    let missingCategories = 0;
    let incomeRows = 0;
    let expenseRows = 0;
    let savingsRows = 0;

    for (const row of includedRows) {
      const amount = parseAmountInput(row.amount) ?? 0;

      // Vklad ani výběr není příjem ani výdaj a kategorii nepotřebuje.
      if (row.savingsGoalId) {
        savingsRows += 1;

        continue;
      }

      if (row.type === "income") {
        income += amount;
        incomeRows += 1;
      } else {
        expenses += amount;
        expenseRows += 1;
      }

      if (!row.categoryId) {
        missingCategories += 1;
      }
    }

    return {
      totalRows: rows.length,
      includedRows: includedRows.length,
      skippedRows: rows.length - includedRows.length,
      income,
      expenses,
      missingCategories,
      possibleDuplicates: rows.filter((row) => row.possibleDuplicate).length,
      incomeRows,
      expenseRows,
      savingsRows,
    };
  }, [rows, includedRows]);

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      const category = categoryById.get(row.categoryId);

      const savingsGoal = savingsGoalById.get(row.savingsGoalId);

      // Stejné hledání jako v Transakcích (bez diakritiky, víc slov).
      const searchableText = [
        row.note,
        category?.label ?? "",
        savingsGoal?.label ?? "",
        row.amount,
      ].join(" ");

      const isSavingsRow = Boolean(row.savingsGoalId);

      // Typ řádku: vklad/výběr do spoření je samostatný typ.
      const rowType: ReviewTypeFilter = isSavingsRow ? "savings" : row.type;

      if (typeFilter !== "all" && rowType !== typeFilter) {
        return false;
      }

      if (
        statusFilter === "missing-category" &&
        (!row.included || row.categoryId || isSavingsRow)
      ) {
        return false;
      }

      if (statusFilter === "possible-duplicate" && !row.possibleDuplicate) {
        return false;
      }

      if (statusFilter === "excluded" && row.included) {
        return false;
      }

      if (categoryFilter && row.categoryId !== categoryFilter) {
        return false;
      }

      if (!matchesSearchText(searchableText, search)) {
        return false;
      }

      return true;
    });
  }, [
    rows,
    typeFilter,
    statusFilter,
    search,
    categoryFilter,
    categoryById,
    savingsGoalById,
  ]);

  const visibleRows = useMemo(
    () => filteredRows.slice(0, visibleCount),
    [filteredRows, visibleCount],
  );

  const hasMoreRows = filteredRows.length > visibleRows.length;

  const selectedRows = useMemo(
    () => rows.filter((row) => row.included && selectedRowIds.includes(row.id)),
    [rows, selectedRowIds],
  );

  const selectedType = useMemo<TransactionType | null>(() => {
    const selectedTypes = Array.from(
      new Set(selectedRows.map((row) => row.type)),
    );

    if (selectedTypes.length !== 1) {
      return null;
    }

    return selectedTypes[0] ?? null;
  }, [selectedRows]);

  // Kolik vybraných je výdajů a kolik příjmů (u smíšeného výběru).
  const selectedTypeCounts = useMemo(
    () => ({
      expense: selectedRows.filter((row) => row.type === "expense").length,
      income: selectedRows.filter((row) => row.type === "income").length,
    }),
    [selectedRows],
  );

  const bulkCategories = useMemo<ImportReviewCategoryOption[]>(() => {
    if (!selectedType) {
      return [];
    }

    return data.options.categories.filter(
      (category) => category.type === selectedType,
    );
  }, [data.options.categories, selectedType]);

  const updateRow: UpdateEditableImportRow = (rowId, key, value) => {
    setRows((currentRows) =>
      currentRows.map((row) =>
        row.id === rowId ? { ...row, [key]: value } : row,
      ),
    );
  };

  /*
   * Výběr kategorie nebo cíle spoření (hodnota ze společného
   * seznamu). Vklad a výběr nemají štítky ani opakování, proto
   * se při volbě cíle zruší.
   */
  const withPickerValue = (
    row: EditableImportRow,
    value: string,
  ): EditableImportRow => {
    const target = parsePickerValue(value);

    if (target.savingsGoalId) {
      return { ...row, ...target, tagIds: [], repeat: "none" };
    }

    return { ...row, ...target };
  };

  const changeRowTarget = (rowId: string, value: string) => {
    setRows((currentRows) =>
      currentRows.map((row) =>
        row.id === rowId ? withPickerValue(row, value) : row,
      ),
    );
  };

  const toggleTag = (rowId: string, tagId: string) => {
    setRows((currentRows) =>
      currentRows.map((row) => {
        if (row.id !== rowId) {
          return row;
        }

        const tagIds = row.tagIds.includes(tagId)
          ? row.tagIds.filter((currentTagId) => currentTagId !== tagId)
          : [...row.tagIds, tagId];

        return { ...row, tagIds };
      }),
    );
  };

  const toggleRowSelection = (rowId: string) => {
    const row = rows.find((currentRow) => currentRow.id === rowId);

    if (!row?.included) {
      return;
    }

    setSelectedRowIds((currentIds) =>
      currentIds.includes(rowId)
        ? currentIds.filter((currentId) => currentId !== rowId)
        : [...currentIds, rowId],
    );
  };

  const clearSelection = () => {
    setSelectedRowIds([]);
  };

  // Zobrazené řádky, které jde vybrat (vyřazené ne).
  const selectableVisibleIds = useMemo(
    () => visibleRows.filter((row) => row.included).map((row) => row.id),
    [visibleRows],
  );

  const allVisibleSelected =
    selectableVisibleIds.length > 0 &&
    selectableVisibleIds.every((id) => selectedRowIds.includes(id));

  const someVisibleSelected =
    !allVisibleSelected &&
    selectableVisibleIds.some((id) => selectedRowIds.includes(id));

  // Zaškrtávátko „Vybrat vše zobrazené“: vybere je, nebo výběr zruší.
  const toggleSelectVisibleRows = () => {
    setSelectedRowIds(allVisibleSelected ? [] : selectableVisibleIds);
  };

  // U smíšeného výběru ponechá jen výdaje, nebo jen příjmy.
  const keepSelectedType = (type: TransactionType) => {
    setSelectedRowIds((currentIds) =>
      currentIds.filter(
        (id) => rows.find((row) => row.id === id)?.type === type,
      ),
    );
  };

  // Hromadné vyřazení vybraných řádků z importu.
  const excludeSelectedRows = () => {
    setRows((currentRows) =>
      currentRows.map((row) =>
        selectedRowIds.includes(row.id) ? { ...row, included: false } : row,
      ),
    );

    clearSelection();
  };

  const toggleIncluded = (rowId: string) => {
    setRows((currentRows) =>
      currentRows.map((row) =>
        row.id === rowId ? { ...row, included: !row.included } : row,
      ),
    );

    setSelectedRowIds((currentIds) =>
      currentIds.filter((currentId) => currentId !== rowId),
    );
  };

  // Hodnota je kategorie, nebo cíl spoření (stejný seznam jako na řádku).
  const applyCategoryToSelectedRows = (value: string) => {
    if (!value || !selectedType) {
      return;
    }

    const { categoryId, savingsGoalId } = parsePickerValue(value);

    const isValidTarget = savingsGoalId
      ? savingsGoalById.has(savingsGoalId)
      : categoryById.get(categoryId)?.type === selectedType;

    if (!isValidTarget) {
      return;
    }

    setRows((currentRows) =>
      currentRows.map((row) => {
        const shouldUpdate =
          selectedRowIds.includes(row.id) &&
          row.included &&
          row.type === selectedType;

        return shouldUpdate ? withPickerValue(row, value) : row;
      }),
    );

    clearSelection();
  };

  const resetVisibleRows = () => {
    setVisibleCount(PAGE_SIZE);
  };

  const changeTypeFilter = (filter: ReviewTypeFilter) => {
    setTypeFilter(filter);
    resetVisibleRows();
  };

  // Přepínač stavu: další klik na zapnutý stav ho vypne.
  const toggleStatusFilter = (filter: Exclude<ReviewStatusFilter, "all">) => {
    setStatusFilter((current) => (current === filter ? "all" : filter));
    resetVisibleRows();
  };

  const changeSearch = (value: string) => {
    setSearch(value);
    resetVisibleRows();
  };

  const changeCategoryFilter = (value: string) => {
    setCategoryFilter(value);
    resetVisibleRows();
  };

  const hasActiveFilters =
    typeFilter !== "all" ||
    statusFilter !== "all" ||
    search.trim() !== "" ||
    categoryFilter !== "";

  const resetFilters = () => {
    setTypeFilter("all");
    setStatusFilter("all");
    setSearch("");
    setCategoryFilter("");
    resetVisibleRows();
  };

  const loadMoreRows = () => {
    setVisibleCount((currentCount) => currentCount + PAGE_SIZE);
  };

  // Proč import zatím nejde dokončit (nebo proč ho server odmítl).
  const showImportError = (description: string) =>
    dialog.alert({
      title: "Import nejde dokončit",
      description,
      tone: "danger",
    });

  const confirmImport = () => {
    if (includedRows.length === 0) {
      void showImportError("Vyber alespoň jednu transakci k uložení.");

      return;
    }

    if (summary.missingCategories > 0) {
      void showImportError(
        "Všechny ukládané transakce musí mít vybranou kategorii nebo cíl spoření.",
      );

      return;
    }

    // Nejprve sestavíme hodnoty z editovatelného formuláře.
    const rawPayload = includedRows.map(buildConfirmRowPayload);

    let payload: ReturnType<typeof validateConfirmTransactionImportRows>;

    try {
      /*
       * Klient i server používají stejná pravidla.
       * Server validaci přesto vždy provede znovu.
       */
      payload = validateConfirmTransactionImportRows(rawPayload);
    } catch (error) {
      void showImportError(
        error instanceof Error
          ? error.message
          : "Některá importovaná transakce obsahuje neplatné údaje.",
      );

      return;
    }

    startTransition(async () => {
      const result = await confirmTransactionImport(
        walletId,
        data.importBatch.id,
        payload,
      );

      /*
       * Úspěšná akce přesměruje na transakce,
       * výsledek se tedy vrátí pouze při chybě.
       */
      if (!result.ok) {
        await showImportError(result.error);
      }
    });
  };

  /*
   * „Dokončit později“: uloží úpravy i vyřazené řádky k importu
   * a vrátí na stránku Import, kde je v Rozpracovaných importech.
   */
  const saveForLater = () => {
    const payload = rows.map((row) => ({
      id: row.id,
      date: row.date,
      amount: parseAmountInput(row.amount),
      type: row.type,
      note: row.note,
      categoryId: row.categoryId || null,
      savingsGoalId: row.savingsGoalId || null,
      tagIds: row.tagIds,
      repeat: row.repeat,
      excluded: !row.included,
    }));

    startTransition(async () => {
      const result = await saveTransactionImportDraft(
        walletId,
        data.importBatch.id,
        payload,
      );

      if (!result.ok) {
        await dialog.alert({
          title: "Import se nepodařilo uložit",
          description: result.error,
          tone: "danger",
        });

        return;
      }

      router.push(`/${walletId}/transakce/import`);
    });
  };

  const cancelImport = async () => {
    const confirmed = await dialog.confirm({
      title: "Zrušit import?",
      description:
        "Nahrané řádky se zahodí a žádné transakce se nevytvoří. Výpis můžeš později nahrát znovu.",
      tone: "danger",
      confirmLabel: "Zrušit import",
      cancelLabel: "Pokračovat v kontrole",
    });

    if (!confirmed) {
      return;
    }

    startTransition(async () => {
      const result = await cancelTransactionImport(
        walletId,
        data.importBatch.id,
      );

      if (!result.ok) {
        await dialog.alert({
          title: "Import se nepodařilo zrušit",
          description: result.error,
          tone: "danger",
        });

        return;
      }

      router.push(`/${walletId}/transakce/import`);
    });
  };

  return {
    rows,
    includedRows,
    filteredRows,
    visibleRows,

    summary,
    typeFilter,
    statusFilter,
    search,
    categoryFilter,
    hasActiveFilters,

    selectedRowIds,
    selectedRows,
    selectedType,
    selectedTypeCounts,
    bulkCategories,
    allVisibleSelected,
    someVisibleSelected,

    isPending,
    hasMoreRows,

    disableConfirm:
      isPending || includedRows.length === 0 || summary.missingCategories > 0,

    updateRow,
    changeRowTarget,
    toggleTag,
    toggleIncluded,
    toggleRowSelection,

    clearSelection,
    toggleSelectVisibleRows,
    keepSelectedType,
    excludeSelectedRows,
    applyCategoryToSelectedRows,
    cancelImport,
    saveForLater,

    changeTypeFilter,
    toggleStatusFilter,
    changeSearch,
    changeCategoryFilter,
    resetFilters,

    loadMoreRows,
    confirmImport,
  };
}
