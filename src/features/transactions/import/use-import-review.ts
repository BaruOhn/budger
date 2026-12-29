"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { useDialog } from "@/components/modals/DialogProvider";
import { useServerAction } from "@/components/ui/use-server-action";

import { PAGE_SIZE } from "../constants";
import {
  cancelTransactionImport,
  confirmTransactionImport,
  saveTransactionImportDraft,
} from "./actions";
import {
  applyPickerValue,
  buildConfirmRowPayload,
  buildDraftRowPayload,
  createEditableImportRow,
  filterImportRows,
  getCommonRowType,
  parsePickerValue,
  summarizeImportRows,
  toggleRowTag,
} from "./import-review";
import type {
  EditableImportRow,
  ImportReviewData,
  TransactionType,
  ReviewStatusFilter,
  ReviewTypeFilter,
  UpdateEditableImportRow,
} from "./types";
import { validateConfirmTransactionImportRows } from "./validation";

interface UseImportReviewParams {
  walletId: string;
  data: ImportReviewData;
}

/**
 * Vrátí stav a akce kontroly importu: upravované řádky, filtry, výběr pro
 * hromadnou úpravu a dokončení importu.
 *
 * Úpravy držíme jen v prohlížeči, server je dostane až po kliknutí na
 * Dokončit import, nebo Dokončit později.
 */
export function useImportReview({ walletId, data }: UseImportReviewParams) {
  const { run, isPending } = useServerAction();
  const router = useRouter();
  const dialog = useDialog();

  const [rows, setRows] = useState<EditableImportRow[]>(() =>
    data.importBatch.rows.map(createEditableImportRow),
  );

  const [typeFilter, setTypeFilter] = useState<ReviewTypeFilter>("all");
  const [statusFilter, setStatusFilter] = useState<ReviewStatusFilter>("all");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);

  const categoryById = useMemo(
    () =>
      new Map(
        data.options.categories.map((category) => [category.id, category]),
      ),
    [data.options.categories],
  );

  const savingsGoalById = useMemo(
    () => new Map(data.options.savingsGoals.map((goal) => [goal.id, goal])),
    [data.options.savingsGoals],
  );

  const includedRows = useMemo(
    () => rows.filter((row) => row.included),
    [rows],
  );

  const summary = useMemo(() => summarizeImportRows(rows), [rows]);

  const filteredRows = useMemo(
    () =>
      filterImportRows(
        rows,
        { type: typeFilter, status: statusFilter, search },
        { categoryById, savingsGoalById },
      ),
    [rows, typeFilter, statusFilter, search, categoryById, savingsGoalById],
  );

  // Vykreslit tisíce řádků najednou by stránku zpomalilo, ukazujeme je po stránkách.
  const visibleRows = useMemo(
    () => filteredRows.slice(0, visibleCount),
    [filteredRows, visibleCount],
  );

  const hasMoreRows = filteredRows.length > visibleRows.length;

  const selectedRows = useMemo(
    () => rows.filter((row) => row.included && selectedRowIds.includes(row.id)),
    [rows, selectedRowIds],
  );

  /*
   * Kategorie patří jen výdajům, nebo jen příjmům. U smíšeného výběru typ
   * chybí a panel místo hromadné kategorie nabídne výběr zúžit podle počtů.
   */
  const selectedType = useMemo(
    () => getCommonRowType(selectedRows),
    [selectedRows],
  );

  const selectedTypeCounts = useMemo(
    () => ({
      expense: selectedRows.filter((row) => row.type === "expense").length,
      income: selectedRows.filter((row) => row.type === "income").length,
    }),
    [selectedRows],
  );

  const bulkCategories = useMemo(() => {
    if (!selectedType) {
      return [];
    }

    return data.options.categories.filter(
      (category) => category.type === selectedType,
    );
  }, [data.options.categories, selectedType]);

  const changeRow = (
    rowId: string,
    change: (row: EditableImportRow) => EditableImportRow,
  ) => {
    setRows((currentRows) =>
      currentRows.map((row) => (row.id === rowId ? change(row) : row)),
    );
  };

  const updateRow: UpdateEditableImportRow = (rowId, key, value) => {
    changeRow(rowId, (row) => ({ ...row, [key]: value }));
  };

  const changeRowTarget = (rowId: string, value: string) => {
    changeRow(rowId, (row) => applyPickerValue(row, value));
  };

  const toggleTag = (rowId: string, tagId: string) => {
    changeRow(rowId, (row) => toggleRowTag(row, tagId));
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

  // Vyřazené řádky neukládáme, takže je hromadná úprava vynechá.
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

  const toggleSelectVisibleRows = () => {
    setSelectedRowIds(allVisibleSelected ? [] : selectableVisibleIds);
  };

  const keepSelectedType = (type: TransactionType) => {
    setSelectedRowIds((currentIds) =>
      currentIds.filter(
        (id) => rows.find((row) => row.id === id)?.type === type,
      ),
    );
  };

  const excludeSelectedRows = () => {
    setRows((currentRows) =>
      currentRows.map((row) =>
        selectedRowIds.includes(row.id) ? { ...row, included: false } : row,
      ),
    );

    clearSelection();
  };

  const toggleIncluded = (rowId: string) => {
    changeRow(rowId, (row) => ({ ...row, included: !row.included }));

    // Počet vybraných má odpovídat řádkům, které hromadná úprava opravdu změní.
    setSelectedRowIds((currentIds) =>
      currentIds.filter((currentId) => currentId !== rowId),
    );
  };

  const applyCategoryToSelectedRows = (value: string) => {
    if (!value || !selectedType) {
      return;
    }

    const { categoryId, savingsGoalId } = parsePickerValue(value);

    // Kategorie jiného typu by řádky zařadila špatně, proto ji znovu ověříme.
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

        return shouldUpdate ? applyPickerValue(row, value) : row;
      }),
    );

    // Výběr zrušíme, aby další hromadná akce omylem nezměnila tytéž řádky.
    clearSelection();
  };

  // Po změně filtru nebo hledání začneme zase první stránkou výsledků.
  const resetVisibleRows = () => {
    setVisibleCount(PAGE_SIZE);
  };

  const changeTypeFilter = (filter: ReviewTypeFilter) => {
    setTypeFilter(filter);
    resetVisibleRows();
  };

  // Stavy nemají volbu Vše, zapnutý stav proto vypne další klik.
  const toggleStatusFilter = (filter: Exclude<ReviewStatusFilter, "all">) => {
    setStatusFilter((current) => (current === filter ? "all" : filter));
    resetVisibleRows();
  };

  const changeSearch = (value: string) => {
    setSearch(value);
    resetVisibleRows();
  };

  const hasActiveFilters =
    typeFilter !== "all" || statusFilter !== "all" || search.trim() !== "";

  const resetFilters = () => {
    setTypeFilter("all");
    setStatusFilter("all");
    setSearch("");
    resetVisibleRows();
  };

  const loadMoreRows = () => {
    setVisibleCount((currentCount) => currentCount + PAGE_SIZE);
  };

  const showImportError = (description: string) =>
    dialog.alert({ title: "Import nejde dokončit", description });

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

    // Stejnou validaci jako server spustíme už tady, abychom chybu ukázali bez odeslání.
    const rawPayload = includedRows.map(buildConfirmRowPayload);

    let payload: ReturnType<typeof validateConfirmTransactionImportRows>;

    try {
      payload = validateConfirmTransactionImportRows(rawPayload);
    } catch (error) {
      void showImportError(
        error instanceof Error
          ? error.message
          : "Některá importovaná transakce obsahuje neplatné údaje.",
      );
      return;
    }

    /*
     * Úspěšná akce přesměruje na Transakce. Při chybě úpravy v kontrole
     * zůstanou a uživatel může uložení zopakovat.
     */
    void run(
      () => confirmTransactionImport(walletId, data.importBatch.id, payload),
      { errorTitle: "Import nejde dokončit" },
    );
  };

  const saveForLater = () => {
    const payload = rows.map(buildDraftRowPayload);

    void run(
      () => saveTransactionImportDraft(walletId, data.importBatch.id, payload),
      {
        errorTitle: "Import se nepodařilo uložit",
        onSuccess: () => router.push(`/${walletId}/transakce/import`),
      },
    );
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

    await run(() => cancelTransactionImport(walletId, data.importBatch.id), {
      errorTitle: "Import se nepodařilo zrušit",
      onSuccess: () => router.push(`/${walletId}/transakce/import`),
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
    resetFilters,
    loadMoreRows,
    confirmImport,
  };
}
