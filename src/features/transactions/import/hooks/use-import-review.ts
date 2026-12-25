"use client";

import { useMemo, useState, useTransition } from "react";
import { unstable_rethrow, useRouter } from "next/navigation";

import { useDialog } from "@/components/modals/DialogProvider";
import { parseAmountInput } from "@/lib/amount";
import { CONNECTION_ERROR_MESSAGE } from "@/lib/connection-error";
import { matchesSearchText } from "@/lib/search-text";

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
} from "../utils/import-review";
import { PAGE_SIZE } from "../../constants";
import {
  canRepeatImportRow,
  validateConfirmTransactionImportRows,
} from "../validation";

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
  const [isPending, startTransition] = useTransition();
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

  /*
   * Filtr běží při každém znaku v hledání nad tisíci řádků, proto kategorie
   * a cíle hledáme v mapě, ne procházením pole.
   */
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
      // I vyřazené, aby počet seděl s filtrem Možné duplicity, který je ukazuje taky.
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

      // Vklad a výběr mají ve filtru vlastní typ, i když je výpis vede jako výdaj nebo příjem.
      const rowType: ReviewTypeFilter = isSavingsRow ? "savings" : row.type;

      if (typeFilter !== "all" && rowType !== typeFilter) {
        return false;
      }

      // Vyřazený řádek neukládáme, takže mu kategorie nechybí.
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

      if (!matchesSearchText(searchableText, search)) {
        return false;
      }

      return true;
    });
  }, [rows, typeFilter, statusFilter, search, categoryById, savingsGoalById]);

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
  const selectedType = useMemo<TransactionType | null>(() => {
    const selectedTypes = Array.from(
      new Set(selectedRows.map((row) => row.type)),
    );

    if (selectedTypes.length !== 1) {
      return null;
    }

    return selectedTypes[0] ?? null;
  }, [selectedRows]);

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
   * Vklad a výběr nemají štítky, proto je při volbě cíle zrušíme.
   * Opakování zůstane jen vkladu.
   */
  const withPickerValue = (
    row: EditableImportRow,
    value: string,
  ): EditableImportRow => {
    const target = parsePickerValue(value);

    if (target.savingsGoalId) {
      return {
        ...row,
        ...target,
        tagIds: [],
        repeat: canRepeatImportRow({ ...row, ...target }) ? row.repeat : "none",
      };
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
    setRows((currentRows) =>
      currentRows.map((row) =>
        row.id === rowId ? { ...row, included: !row.included } : row,
      ),
    );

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

        return shouldUpdate ? withPickerValue(row, value) : row;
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

    startTransition(async () => {
      try {
        const result = await confirmTransactionImport(
          walletId,
          data.importBatch.id,
          payload,
        );

        // Úspěšná akce přesměruje na Transakce, výsledek přijde jen s chybou.
        if (result && !result.ok) {
          await showImportError(result.error);
        }
      } catch (error) {
        // Přesměrování po úspěchu přichází jako vyhozená chyba.
        unstable_rethrow(error);

        // Úpravy v kontrole zůstanou, uživatel může uložení zopakovat.
        await showImportError(CONNECTION_ERROR_MESSAGE);
      }
    });
  };

  const saveForLater = () => {
    /*
     * Posíláme i vyřazené a nedokončené řádky, aby se kontrola otevřela
     * ve stejném stavu; neplatné hodnoty server jen neuloží.
     */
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
      let error: string;

      try {
        const result = await saveTransactionImportDraft(
          walletId,
          data.importBatch.id,
          payload,
        );

        if (result.ok) {
          router.push(`/${walletId}/transakce/import`);
          return;
        }

        error = result.error;
      } catch {
        error = CONNECTION_ERROR_MESSAGE;
      }

      await dialog.alert({
        title: "Import se nepodařilo uložit",
        description: error,
      });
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
      let error: string;

      try {
        const result = await cancelTransactionImport(
          walletId,
          data.importBatch.id,
        );

        if (result.ok) {
          router.push(`/${walletId}/transakce/import`);
          return;
        }

        error = result.error;
      } catch {
        error = CONNECTION_ERROR_MESSAGE;
      }

      await dialog.alert({
        title: "Import se nepodařilo zrušit",
        description: error,
      });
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
