"use client";

import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { ImportReviewClientPageProps } from "../types";
import { useImportReview } from "../hooks/useImportReview";
import { ImportReviewToolbar } from "./ImportReviewToolbar";
import { ImportTransactionCard } from "./ImportTransactionCard";
import { PAGE_SIZE } from "../../constants";

export default function ImportReviewClientPage({
  walletId,
  data,
}: ImportReviewClientPageProps) {
  const review = useImportReview({ walletId, data });

  return (
    <div className="flex flex-col gap-4">
      {data.importBatch.skippedForeignRows > 0 && (
        <p
          role="status"
          className="
            flex items-start gap-3
            rounded-l-3xl
            border border-warning/30
            bg-warning-subtle
            px-5 py-4
            text-sm font-bold
            text-foreground
          "
        >
          <TriangleAlert
            size={18}
            aria-hidden="true"
            className="shrink-0 text-warning"
          />
          Přeskočené transakce v cizí měně:{" "}
          {data.importBatch.skippedForeignRows} (
          {data.importBatch.skippedCurrencies.join(", ")}). Aplikace eviduje jen
          koruny, proto v importu nejsou.
        </p>
      )}

      <ImportReviewToolbar
        fileName={data.importBatch.fileName}
        summary={review.summary}
        visibleCount={review.visibleRows.length}
        filteredCount={review.filteredRows.length}
        activeFilter={review.activeFilter}
        search={review.search}
        categoryFilter={review.categoryFilter}
        categories={data.options.categories}
        isPending={review.isPending}
        disableConfirm={review.disableConfirm}
        selectedCount={review.selectedRows.length}
        selectedType={review.selectedType}
        bulkCategories={review.bulkCategories}
        savingsGoals={data.options.savingsGoals}
        onSelectVisibleRows={review.selectVisibleRows}
        onClearSelection={review.clearSelection}
        onApplyCategoryToSelectedRows={review.applyCategoryToSelectedRows}
        onConfirm={review.confirmImport}
        onCancel={review.cancelImport}
        onFilterChange={review.changeFilter}
        onSearchChange={review.changeSearch}
        onCategoryFilterChange={review.changeCategoryFilter}
      />

      <div className="flex flex-col gap-3">
        {review.visibleRows.map((row) => (
          <ImportTransactionCard
            key={row.id}
            row={row}
            selected={review.selectedRowIds.includes(row.id)}
            categories={data.options.categories}
            savingsGoals={data.options.savingsGoals}
            tags={data.options.tags}
            repeats={data.options.repeats}
            updateRow={review.updateRow}
            onTargetChange={review.changeRowTarget}
            toggleTag={review.toggleTag}
            onToggleSelected={() => review.toggleRowSelection(row.id)}
            onToggleIncluded={() => review.toggleIncluded(row.id)}
          />
        ))}
      </div>

      {review.filteredRows.length === 0 && (
        <div
          className="
            rounded-l-3xl
            bg-surface/50
            p-12
            text-center
            shadow-sm
          "
        >
          <p
            className="
              text-xl font-bold
              text-foreground
            "
          >
            Žádné transakce neodpovídají filtrům.
          </p>

          <p
            className="
              mt-2
              text-sm
              text-foreground-muted
            "
          >
            Zkus zrušit hledání, změnit kategorii nebo resetovat filtry.
          </p>

          <Button
            variant="outline"
            onClick={review.resetFilters}
            className="
              mt-5 h-9
              rounded-full
              px-5
              text-sm font-bold
            "
          >
            Resetovat filtry
          </Button>
        </div>
      )}

      {review.hasMoreRows && (
        <div className="flex justify-center pb-8 pt-4">
          <Button
            variant="outline"
            onClick={review.loadMoreRows}
            className="
              h-10 rounded-full
              px-8
              text-sm font-bold
              shadow-sm
            "
          >
            Načíst dalších{" "}
            {Math.min(
              PAGE_SIZE,
              review.filteredRows.length - review.visibleRows.length,
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
