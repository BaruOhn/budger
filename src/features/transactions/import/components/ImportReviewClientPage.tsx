"use client";

import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import InlineAlert from "@/components/ui/InlineAlert";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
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
        <div className={PAGE_GUTTER_RIGHT}>
          <InlineAlert tone="warning">
            Přeskočené transakce v cizí měně:{" "}
            {data.importBatch.skippedForeignRows} (
            {data.importBatch.skippedCurrencies.join(", ")}). Aplikace eviduje
            jen koruny, proto v importu nejsou.
          </InlineAlert>
        </div>
      )}

      <ImportReviewToolbar
        fileName={data.importBatch.fileName}
        summary={review.summary}
        typeFilter={review.typeFilter}
        statusFilter={review.statusFilter}
        search={review.search}
        categoryFilter={review.categoryFilter}
        categories={data.options.categories}
        hasActiveFilters={review.hasActiveFilters}
        isPending={review.isPending}
        disableConfirm={review.disableConfirm}
        selectedCount={review.selectedRows.length}
        selectedType={review.selectedType}
        selectedTypeCounts={review.selectedTypeCounts}
        bulkCategories={review.bulkCategories}
        savingsGoals={data.options.savingsGoals}
        onClearSelection={review.clearSelection}
        onKeepSelectedType={review.keepSelectedType}
        onExcludeSelectedRows={review.excludeSelectedRows}
        onApplyCategoryToSelectedRows={review.applyCategoryToSelectedRows}
        onConfirm={review.confirmImport}
        onCancel={review.cancelImport}
        onSaveForLater={review.saveForLater}
        onTypeFilterChange={review.changeTypeFilter}
        onStatusFilterToggle={review.toggleStatusFilter}
        onSearchChange={review.changeSearch}
        onCategoryFilterChange={review.changeCategoryFilter}
        onResetFilters={review.resetFilters}
        selectableVisibleCount={
          review.visibleRows.filter((row) => row.included).length
        }
        allVisibleSelected={review.allVisibleSelected}
        someVisibleSelected={review.someVisibleSelected}
        onToggleSelectVisible={review.toggleSelectVisibleRows}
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
        <EmptyState
          variant="card"
          icon={SearchX}
          title="Žádné transakce neodpovídají filtrům"
          description="Zkus zrušit hledání, změnit kategorii nebo resetovat filtry."
        >
          <Button
            variant="secondary"
            onClick={review.resetFilters}
            className="
              h-9
              rounded-full
              px-5
              text-sm font-bold
            "
          >
            Resetovat filtry
          </Button>
        </EmptyState>
      )}

      {review.hasMoreRows && (
        <div className="flex justify-center pb-8 pt-4">
          <Button
            variant="secondary"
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
