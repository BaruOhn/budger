"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

import { useDialog } from "@/components/modals/DialogProvider";
import ArchiveSection from "@/components/ui/ArchiveSection";
import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton } from "@/components/ui/PageActions";
import { useArchiveActions } from "@/components/ui/use-archive-actions";
import { useViewMode } from "@/components/ui/use-view-mode";
import ViewModeToggle from "@/components/ui/ViewModeToggle";
import WalletSettingsHeader from "@/features/wallets/components/WalletSettingsHeader";
import { pluralize } from "@/lib/formatters";
import type { ViewMode } from "@/lib/view-mode";

import { deleteCategory, restoreCategory } from "../actions";
import type { CategoriesPageData, Category } from "../types";
import CategoryModal from "./CategoryModal";
import CategorySection from "./CategorySection";

const CATEGORY_ACTIONS = [
  { id: "add-category", label: "Nová kategorie", icon: "plus" as const },
];

/**
 * Vykreslí záložku Kategorie v Nastavení peněženky: aktivní kategorie
 * výdajů a příjmů, archiv a okno úpravy.
 */
export default function CategoriesClientPage({
  data,
  walletId,
  initialViewMode,
}: {
  data: CategoriesPageData;
  walletId: string;
  // Naposledy zvolené zobrazení z cookie.
  initialViewMode: ViewMode;
}) {
  const router = useRouter();
  const dialog = useDialog();
  const [viewMode, setViewMode] = useViewMode("categories", initialViewMode);

  // `null` je nová kategorie, `undefined` zavřené okno.
  const [editing, setEditing] = useState<Category | null | undefined>();

  const hasActiveCategories = data.expense.length > 0 || data.income.length > 0;
  const archivedCount =
    data.archivedExpense.length + data.archivedIncome.length;

  const archive = useArchiveActions<Category>({
    remove: (category) => deleteCategory(walletId, category.id),
    restore: (category) => restoreCategory(walletId, category.id),
    removeErrorTitle: "Kategorii se nepodařilo smazat",
    restoreErrorTitle: "Kategorii se nepodařilo obnovit",

    // Server by smazání odmítl taky, tady to vysvětlíme bez čekání.
    canRemove: async (category) => {
      const count = category.usage.activeRecurringTransactions;

      if (count === 0) {
        return true;
      }

      await dialog.alert({
        title: "Kategorii nejde smazat",
        description:
          count === 1
            ? `Kategorie „${category.name}“ je používána aktivní nebo pozastavenou pravidelnou platbou. Nejdřív jí vyber jinou kategorii, nebo pravidelnou platbu smaž.`
            : `Kategorie „${category.name}“ je používána ${count} aktivními nebo pozastavenými pravidelnými platbami. Nejdřív jim vyber jinou kategorii, nebo pravidelné platby smaž.`,
        confirmLabel: "Rozumím",
      });

      return false;
    },

    confirmRemove: (category) =>
      category.usage.total > 0
        ? {
            title: "Archivovat kategorii?",
            description: (
              <>
                Kategorie{" "}
                <strong className="text-foreground">{category.name}</strong>{" "}
                zmizí z běžných výběrů, ale zůstane zachována u historických
                záznamů.
              </>
            ),
            tone: "warning",
            confirmLabel: "Archivovat kategorii",
            cancelLabel: "Ponechat kategorii",
          }
        : {
            title: "Trvale smazat kategorii?",
            description: (
              <>
                Kategorii{" "}
                <strong className="text-foreground">{category.name}</strong> po
                smazání už nepůjde obnovit.
              </>
            ),
            tone: "danger",
            confirmLabel: "Trvale smazat kategorii",
            cancelLabel: "Ponechat kategorii",
          },

    confirmRestore: (category) => ({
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
    }),
  });

  const closeModal = () => setEditing(undefined);

  const removeEditing = async () => {
    if (editing && (await archive.remove(editing))) {
      closeModal();
    }
  };

  return (
    <>
      {/* Na mobilu je stejná akce v plovoucím „+“. */}
      <WalletSettingsHeader
        walletId={walletId}
        actions={
          <PageActionButton icon={Plus} onClick={() => setEditing(null)}>
            Nová kategorie
          </PageActionButton>
        }
      />

      <div className="flex flex-col gap-8">
        {hasActiveCategories ? (
          <>
            <CategorySection
              label="Výdaje"
              emptyMessage="Zatím žádné kategorie výdajů."
              categories={data.expense}
              viewMode={viewMode}
              onOpen={setEditing}
              headerAction={
                <ViewModeToggle value={viewMode} onChange={setViewMode} />
              }
            />

            <CategorySection
              label="Příjmy"
              emptyMessage="Zatím žádné kategorie příjmů."
              categories={data.income}
              viewMode={viewMode}
              onOpen={setEditing}
            />
          </>
        ) : (
          <BudgerEmptyState
            title="Zatím žádné aktivní kategorie"
            description={
              archivedCount > 0
                ? "Vytvoř si kategorie pro své příjmy a výdaje, nebo obnov některou z archivu."
                : "Vytvoř si kategorie pro své příjmy a výdaje."
            }
          />
        )}

        {archivedCount > 0 && (
          <ArchiveSection
            title="Archivované kategorie"
            countLabel={`${archivedCount} ${pluralize(archivedCount, "kategorie", "kategorie", "kategorií")}`}
          >
            <div className="space-y-8">
              {data.archivedExpense.length > 0 && (
                <CategorySection
                  label="Archivované výdaje"
                  emptyMessage="Žádné archivované kategorie výdajů."
                  categories={data.archivedExpense}
                  viewMode={viewMode}
                  onOpen={archive.restore}
                />
              )}

              {data.archivedIncome.length > 0 && (
                <CategorySection
                  label="Archivované příjmy"
                  emptyMessage="Žádné archivované kategorie příjmů."
                  categories={data.archivedIncome}
                  viewMode={viewMode}
                  onOpen={archive.restore}
                />
              )}
            </div>
          </ArchiveSection>
        )}

        <FloatingActionButton
          actions={CATEGORY_ACTIONS}
          onAction={() => setEditing(null)}
        />

        {editing !== undefined && (
          <CategoryModal
            key={editing?.id ?? "new-category"}
            isOpen
            category={editing}
            onClose={closeModal}
            onSaved={() => {
              closeModal();
              router.refresh();
            }}
            walletId={walletId}
            // Používanou kategorii jde jen archivovat, nepoužitou smazat.
            onArchive={
              editing && editing.usage.total > 0 ? removeEditing : undefined
            }
            onDelete={
              editing && editing.usage.total === 0 ? removeEditing : undefined
            }
          />
        )}
      </div>
    </>
  );
}
