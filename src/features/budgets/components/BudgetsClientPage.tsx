"use client";

import { useState, type ReactNode } from "react";

import { Plus } from "lucide-react";

import { useDialog } from "@/components/modals/DialogProvider";
import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import { PageActionButton, PageActions } from "@/components/ui/PageActions";
import PageHeader from "@/components/ui/PageHeader";

import { GuideButton } from "@/features/tips/components/GuideButton";
import { BUDGET_GUIDE } from "@/features/tips/guides";

import BudgetCarryOverList from "./BudgetCarryOverList";
import BudgetListItem from "./BudgetListItem";
import BudgetsInteractivity from "./BudgetsInteractivity";

import type { MonthKey } from "@/lib/history/period";

import type { BudgetCarryOverItem } from "../budgetCarryOver";
import type { BudgetsPageData } from "../types";

import { carryOverBudget } from "../actions";

interface BudgetsClientPageProps {
  data: BudgetsPageData;
  walletId: string;
  monthKey: MonthKey;
  monthLabel: string;

  // Měsíc pro větu jako v nadpisu: „červen“, u jiného roku „červen 2025“.
  titleMonthLabel: string;

  /*
   * Nový rozpočet a převod z minulého měsíce jen v posledních 12
   * měsících (rozhodnutí 33); starší měsíc rozpočty jen ukazuje.
   */
  canCreate: boolean;

  // Výběr měsíce vedle nadpisu (vykresluje ho server).
  monthDropdown: ReactNode;
}

export default function BudgetsClientPage({
  data,
  walletId,
  monthKey,
  monthLabel,
  titleMonthLabel,
  canCreate,
  monthDropdown,
}: BudgetsClientPageProps) {
  const dialog = useDialog();

  const [isModalOpen, setIsModalOpen] = useState(false);

  /*
   * Z karty se otevírá detail (rozhodnutí 27); úprava, smazání
   * a připnutí jsou v detailu. Okno zde jen vytváří nový rozpočet.
   */
  const openCreate = () => setIsModalOpen(true);

  const closeModal = () => setIsModalOpen(false);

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

  const hasBudgets = data.budgets.length > 0;

  return (
    <>
      <PageHeader
        title="Rozpočty"
        titleMonth={monthDropdown}
        rightContent={
          <PageActions>
            {/* Žárovka průvodce (NEW-7) vlevo od tlačítek akcí. */}
            <GuideButton
              guide={BUDGET_GUIDE}
              action={
                canCreate
                  ? { label: "Vytvořit rozpočet", onClick: openCreate }
                  : undefined
              }
            />

            {canCreate && (
              <PageActionButton icon={Plus} onClick={openCreate}>
                Nový rozpočet
              </PageActionButton>
            )}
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
            />
          ))}
        </div>
      ) : (
        <div className="w-full">
          <BudgerEmptyState
            title={`Žádné rozpočty na ${titleMonthLabel}`}
            description={
              canCreate
                ? "Vytvoř si rozpočet na vybraný měsíc a začni mít své finance pod kontrolou."
                : "V tomto měsíci žádný rozpočet nebyl. Nový rozpočet jde založit jen v posledních 12 měsících."
            }
          />
        </div>
      )}

      {canCreate && (
        <BudgetCarryOverList
          monthLabel={data.carryOver.monthLabel}
          items={data.carryOver.items}
          onCarryOver={handleCarryOver}
          pendingId={carryOverPendingId}
        />
      )}

      <BudgetsInteractivity
        categories={data.categories}
        walletId={walletId}
        monthKey={monthKey}
        monthLabel={monthLabel}
        isModalOpen={isModalOpen}
        onCreate={canCreate ? openCreate : undefined}
        onClose={closeModal}
        budgetToEdit={null}
      />
    </>
  );
}
