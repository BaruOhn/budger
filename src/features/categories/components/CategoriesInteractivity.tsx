"use client";

import { useState } from "react";

import { useRouter } from "next/navigation";

import { Archive, ChevronDown } from "lucide-react";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";

import FloatingActionButton from "@/components/ui/FloatingActionButton";

import ViewModeToggle, { type ViewMode } from "@/components/ui/ViewModeToggle";

import CategoryModal from "./CategoryModal";
import CategorySection from "./CategorySection";

import { deleteCategory, restoreCategory } from "../actions";

import type { CategoriesPageData, Category } from "../types";
import { useDialog } from "@/components/modals/DialogProvider";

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
  const router = useRouter();

  const dialog = useDialog();

  const [viewMode, setViewMode] = useState<ViewMode>("list");

  const [showArchived, setShowArchived] = useState(false);

  const [pendingRestoreId, setPendingRestoreId] = useState<string | null>(null);

  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const [modalState, setModalState] = useState<ModalState>({
    isOpen: false,

    category: null,
  });

  const hasActiveCategories = data.expense.length > 0 || data.income.length > 0;

  const archivedCount =
    data.archivedExpense.length + data.archivedIncome.length;

  const hasArchivedCategories = archivedCount > 0;

  const openAddModal = () => {
    setModalState({
      isOpen: true,

      category: null,
    });
  };

  const openEditModal = (category: Category) => {
    if (category.archived) {
      return;
    }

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

  const handleSaved = () => {
    closeModal();
    router.refresh();
  };

  const handleDelete = async (category: Category) => {
    if (pendingDeleteId || pendingRestoreId) {
      return;
    }

    const activeRecurringCount = category.usage.activeRecurringTransactions;

    if (activeRecurringCount > 0) {
      await dialog.alert({
        title: "Kategorii nelze odstranit",
        description:
          activeRecurringCount === 1
            ? `Kategorie „${category.name}“ je používána aktivní nebo pozastavenou pravidelnou platbou. Nejdříve jí vyberte jinou kategorii nebo pravidelnou platbu ukončete.`
            : `Kategorie „${category.name}“ je používána ${activeRecurringCount} aktivními nebo pozastavenými pravidelnými platbami. Nejdříve jim vyberte jinou kategorii nebo pravidelné platby ukončete.`,
        tone: "warning",
        confirmLabel: "Rozumím",
      });

      return;
    }

    const willBeArchived = category.usage.total > 0;

    const confirmed = await dialog.confirm({
      title: willBeArchived
        ? "Archivovat kategorii?"
        : "Trvale smazat kategorii?",

      description: willBeArchived ? (
        <>
          Kategorie <strong className="text-foreground">{category.name}</strong>{" "}
          zmizí z běžných výběrů, ale zůstane zachována u historických záznamů.
        </>
      ) : (
        <>
          Kategorie <strong className="text-foreground">{category.name}</strong>{" "}
          bude trvale odstraněna.{" "}
          <strong className="text-foreground">
            Tuto akci nelze vrátit zpět.
          </strong>
        </>
      ),

      tone: willBeArchived ? "warning" : "danger",

      confirmLabel: willBeArchived
        ? "Archivovat kategorii"
        : "Trvale smazat kategorii",

      cancelLabel: "Ponechat kategorii",
    });

    if (!confirmed) {
      return;
    }

    setPendingDeleteId(category.id);

    try {
      await deleteCategory(walletId, category.id);

      router.refresh();
    } catch (error) {
      console.error("Chyba při odstraňování kategorie:", error);

      await dialog.alert({
        title: "Kategorii se nepodařilo odstranit",
        description:
          error instanceof Error && error.message
            ? error.message
            : "Při odstraňování kategorie došlo k neočekávané chybě.",
        tone: "danger",
        confirmLabel: "Zavřít",
      });
    } finally {
      setPendingDeleteId(null);
    }
  };

  const handleRestore = async (category: Category) => {
    if (pendingRestoreId || pendingDeleteId) {
      return;
    }

    const confirmed = await dialog.confirm({
      title: "Obnovit kategorii?",
      description: (
        <>
          Kategorie <strong className="text-foreground">{category.name}</strong>{" "}
          se znovu objeví ve výběrech pro nové transakce a další záznamy.
        </>
      ),
      tone: "primary",
      confirmLabel: "Obnovit kategorii",
      cancelLabel: "Ponechat archivovanou",
    });

    if (!confirmed) {
      return;
    }

    setPendingRestoreId(category.id);

    try {
      await restoreCategory(walletId, category.id);

      router.refresh();
    } catch (error) {
      console.error("Chyba při obnovování kategorie:", error);

      await dialog.alert({
        title: "Kategorii se nepodařilo obnovit",
        description:
          error instanceof Error && error.message
            ? error.message
            : "Při obnovování kategorie došlo k neočekávané chybě.",
        tone: "danger",
        confirmLabel: "Zavřít",
      });
    } finally {
      setPendingRestoreId(null);
    }
  };

  return (
    <div className="flex flex-col gap-8 pb-24">
      {hasActiveCategories ? (
        <>
          <CategorySection
            label="Výdaje"
            emptyMessage="Zatím žádné kategorie výdajů."
            categories={data.expense}
            viewMode={viewMode}
            onEdit={openEditModal}
            onDelete={handleDelete}
            pendingDeleteId={pendingDeleteId}
            headerAction={
              <ViewModeToggle value={viewMode} onChange={setViewMode} />
            }
          />

          <CategorySection
            label="Příjmy"
            emptyMessage="Zatím žádné kategorie příjmů."
            categories={data.income}
            viewMode={viewMode}
            onEdit={openEditModal}
            onDelete={handleDelete}
            pendingDeleteId={pendingDeleteId}
          />
        </>
      ) : (
        <BudgerEmptyState
          title="Zatím žádné aktivní kategorie"
          description="Vytvořte novou kategorii tlačítkem níže. Dříve odstraněné kategorie zůstávají dostupné v archivu."
        />
      )}

      {hasArchivedCategories && (
        <section>
          <button
            type="button"
            onClick={() => setShowArchived((current) => !current)}
            aria-expanded={showArchived}
            className="
              flex w-full
              items-center justify-between
              gap-4
              rounded-l-3xl
              bg-surface-subtle
              px-4 py-4
              text-left
              transition-colors
              hover:bg-surface-hover
              focus-visible:outline-none
              focus-visible:ring-2
              focus-visible:ring-focus-ring
              md:px-6
            "
          >
            <span className="flex items-center gap-3">
              <span
                className="
                  flex size-9
                  items-center justify-center
                  rounded-full
                  bg-surface
                  text-foreground-muted
                "
              >
                <Archive size={17} aria-hidden />
              </span>

              <span>
                <span className="block text-sm font-black text-foreground">
                  Archivované kategorie
                </span>

                <span className="mt-0.5 block text-xs font-medium text-foreground-muted">
                  {archivedCount}{" "}
                  {archivedCount < 5 ? "kategorie" : "kategorií"}
                </span>
              </span>
            </span>

            <ChevronDown
              size={19}
              aria-hidden
              className={
                showArchived
                  ? "rotate-180 text-foreground-muted transition-transform"
                  : "text-foreground-muted transition-transform"
              }
            />
          </button>

          {showArchived && (
            <div className="mt-5 space-y-8">
              {data.archivedExpense.length > 0 && (
                <CategorySection
                  label="Archivované výdaje"
                  emptyMessage="Žádné archivované kategorie výdajů."
                  categories={data.archivedExpense}
                  viewMode={viewMode}
                  onRestore={handleRestore}
                  pendingRestoreId={pendingRestoreId}
                />
              )}

              {data.archivedIncome.length > 0 && (
                <CategorySection
                  label="Archivované příjmy"
                  emptyMessage="Žádné archivované kategorie příjmů."
                  categories={data.archivedIncome}
                  viewMode={viewMode}
                  onRestore={handleRestore}
                  pendingRestoreId={pendingRestoreId}
                />
              )}
            </div>
          )}
        </section>
      )}

      <FloatingActionButton
        actions={CATEGORY_ACTIONS}
        onAction={(id) => {
          if (id === "add-cat") {
            openAddModal();
          }
        }}
      />

      {modalState.isOpen && (
        <CategoryModal
          key={modalState.category?.id ?? "new-category"}
          isOpen
          category={modalState.category}
          onClose={closeModal}
          onSaved={handleSaved}
          walletId={walletId}
        />
      )}
    </div>
  );
}
