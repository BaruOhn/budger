"use client";

import { useState, useTransition, type ReactNode } from "react";

import { Plus } from "lucide-react";

import { useDialog } from "@/components/modals/DialogProvider";
import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import { PageActionButton, PageActions } from "@/components/ui/PageActions";
import PageHeader from "@/components/ui/PageHeader";

import BudgetCarryOverList from "./BudgetCarryOverList";
import BudgetListItem from "./BudgetListItem";
import BudgetsInteractivity from "./BudgetsInteractivity";

import type { MonthKey } from "@/lib/history/period";

import type { BudgetCarryOverItem } from "../budgetCarryOver";
import type { BudgetEditData, BudgetsPageData } from "../types";

import { carryOverBudget, deleteBudget, setBudgetPinned } from "../actions";

interface BudgetsClientPageProps {
  data: BudgetsPageData;
  walletId: string;
  monthKey: MonthKey;
  monthLabel: string;

  // Výběr měsíce vedle nadpisu (vykresluje ho server).
  monthDropdown: ReactNode;
}

export default function BudgetsClientPage({
  data,
  walletId,
  monthKey,
  monthLabel,
  monthDropdown,
}: BudgetsClientPageProps) {
  const dialog = useDialog();

  const [isModalOpen, setIsModalOpen] = useState(false);

  const [budgetToEdit, setBudgetToEdit] = useState<BudgetEditData | null>(null);

  const openCreate = () => {
    /*
     * Při vytváření musíme odstranit
     * případný starý editační stav.
     */
    setBudgetToEdit(null);
    setIsModalOpen(true);
  };

  const openEdit = (budgetData: BudgetEditData) => {
    setBudgetToEdit(budgetData);

    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setBudgetToEdit(null);
  };

  const handleDelete = async (budgetId: string) => {
    const confirmed = await dialog.confirm({
      title: "Smazat rozpočet?",
      description: "Přijdete o nastavené limity. Transakce zůstanou zachované.",
      tone: "danger",
      confirmLabel: "Smazat rozpočet",
      cancelLabel: "Ponechat rozpočet",
    });

    if (!confirmed) {
      return;
    }

    const result = await deleteBudget(walletId, budgetId);

    if (!result.ok) {
      await dialog.alert({
        title: "Rozpočet se nepodařilo smazat",
        description: result.error,
        tone: "danger",
      });
    }
  };

  // Převáděný rozpočet minulého měsíce (tlačítko je mezitím vypnuté).
  const [carryOverPendingId, setCarryOverPendingId] = useState<string | null>(
    null,
  );

  /*
   * Převod z minulého měsíce (NEW-5): rozpočet se založí rovnou
   * s původním nastavením (rozhodnuto 1. 12. 2026) a upravit ho
   * jde jako každý jiný. Nepřevedené archivované kategorie
   * stránka oznámí.
   */
  const handleCarryOver = async (item: BudgetCarryOverItem) => {
    setCarryOverPendingId(item.id);

    const result = await carryOverBudget(walletId, item.id, monthKey);

    setCarryOverPendingId(null);

    if (!result.ok) {
      await dialog.alert({
        title: "Rozpočet se nepodařilo převést",
        description: result.error,
        tone: "danger",
      });

      return;
    }

    if (result.data.skippedCategoryNames.length > 0) {
      await dialog.alert({
        title: "Rozpočet je převedený",
        description: `Rozpočet „${item.name}“ je převedený, archivované kategorie se ale nepřevedly: ${result.data.skippedCategoryNames.join(", ")}.`,
        tone: "warning",
      });
    }
  };

  const [pinPendingId, setPinPendingId] = useState<string | null>(null);

  const [, startPinTransition] = useTransition();

  // Připnutí rozpočtu na Přehled (rozhodnutí 20); jiný v měsíci se odepne.
  const togglePin = (budgetId: string, pinned: boolean) => {
    setPinPendingId(budgetId);

    startPinTransition(async () => {
      const result = await setBudgetPinned(walletId, budgetId, !pinned);

      setPinPendingId(null);

      if (!result.ok) {
        await dialog.alert({
          title: "Připnutí se nepodařilo změnit",
          description: result.error,
          tone: "danger",
        });
      }
    });
  };

  const hasBudgets = data.budgets.length > 0;

  return (
    <>
      <PageHeader
        title="Rozpočty"
        titleAddon={monthDropdown}
        rightContent={
          <PageActions>
            <PageActionButton icon={Plus} onClick={openCreate}>
              Nový rozpočet
            </PageActionButton>
          </PageActions>
        }
      />

      {hasBudgets ? (
        <div className="flex w-full flex-col gap-4">
          {data.budgets.map((budget) => (
            <BudgetListItem
              key={budget.id}
              budget={budget}
              walletId={walletId}
              onEdit={() => openEdit(budget.editData)}
              onDelete={() => handleDelete(budget.id)}
              onTogglePin={() => togglePin(budget.id, budget.pinned)}
              isPinPending={pinPendingId === budget.id}
            />
          ))}
        </div>
      ) : (
        <div className="w-full">
          <BudgerEmptyState
            title={`Žádné rozpočty pro ${monthLabel}`}
            description="Vytvoř si rozpočet pro vybraný měsíc a začni mít své finance pod kontrolou."
          />
        </div>
      )}

      <BudgetCarryOverList
        monthLabel={data.carryOver.monthLabel}
        items={data.carryOver.items}
        onCarryOver={handleCarryOver}
        pendingId={carryOverPendingId}
      />

      <BudgetsInteractivity
        categories={data.categories}
        walletId={walletId}
        monthKey={monthKey}
        monthLabel={monthLabel}
        isModalOpen={isModalOpen}
        onCreate={openCreate}
        onClose={closeModal}
        budgetToEdit={budgetToEdit}
      />
    </>
  );
}
