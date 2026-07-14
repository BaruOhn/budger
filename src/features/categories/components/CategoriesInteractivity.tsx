"use client";

import {
  useState,
} from "react";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import ViewModeToggle, {
  type ViewMode,
} from "@/components/ui/ViewModeToggle";

import CategoryModal from "./CategoryModal";

import {
  CategoriesPageData,
  Category,
} from "../types";
import CategorySection from "./CategorySection";

const CATEGORY_ACTIONS = [
  {
    id: "add-cat",
    label: "Nová kategorie",
    icon: "plus" as const,
  },
];

interface ModalState {
  isOpen: boolean;
  category: Category | null;
}

export default function CategoriesInteractivity({
  data,
  walletId,
}: {
  data: CategoriesPageData;
  walletId: string;
}) {
  const [viewMode, setViewMode] =
    useState<ViewMode>("list");

  const [modalState, setModalState] =
    useState<ModalState>({
      isOpen: false,
      category: null,
    });

  const openAddModal = () => {
    setModalState({
      isOpen: true,
      category: null,
    });
  };

  const openEditModal = (
    category: Category,
  ) => {
    setModalState({
      isOpen: true,
      category,
    });
  };

  const closeModal = () => {
    setModalState({
      isOpen: false,
      category: null,
    });
  };

  const hasCategories =
    data.expense.length > 0 ||
    data.income.length > 0;

  return (
    <div className="flex flex-col gap-8 pb-24">
      {hasCategories ? (
        <>
          <CategorySection
            label="Výdaje"
            emptyMessage="Zatím žádné kategorie výdajů."
            categories={data.expense}
            viewMode={viewMode}
            onEdit={openEditModal}
            headerAction={
              <ViewModeToggle
                value={viewMode}
                onChange={setViewMode}
              />
            }
          />

          <CategorySection
            label="Příjmy"
            emptyMessage="Zatím žádné kategorie příjmů."
            categories={data.income}
            viewMode={viewMode}
            onEdit={openEditModal}
          />
        </>
      ) : (
        <BudgerEmptyState
          title="Zatím žádné kategorie"
          description="Vytvoř si první kategorii a uspořádej své příjmy a výdaje."
        />
      )}

      <FloatingActionButton
        actions={CATEGORY_ACTIONS}
        onAction={(id) => {
          if (id === "add-cat") {
            openAddModal();
          }
        }}
      />

      <CategoryModal
        isOpen={modalState.isOpen}
        category={modalState.category}
        onClose={closeModal}
        walletId={walletId}
      />
    </div>
  );
}