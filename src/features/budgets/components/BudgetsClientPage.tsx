"use client";

import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";

import { useDialog } from "@/components/modals/DialogProvider";
import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton, PageActions } from "@/components/ui/PageActions";
import PageHeader from "@/components/ui/PageHeader";
import { useServerAction } from "@/components/ui/use-server-action";
import GuideButton from "@/features/tips/components/GuideButton";
import { BUDGET_GUIDE } from "@/features/tips/guides";
import type { MonthKey } from "@/lib/month-period";

import { carryOverBudget } from "../actions";
import type { BudgetCarryOverItem } from "../budget-carry-over";
import type { BudgetsPageData } from "../types";
import BudgetCarryOverList from "./BudgetCarryOverList";
import BudgetListItem from "./BudgetListItem";
import BudgetModal from "./BudgetModal";

/**
 * Vykreslí stránku Rozpočty: karty rozpočtů měsíce a nabídku převodu
 * z minulého měsíce. Karta otevře detail, úprava a smazání jsou tam,
 * okno na této stránce jen zakládá nový rozpočet.
 */
export default function BudgetsClientPage({
  data,
  walletId,
  monthKey,
  monthLabel,
  titleMonthLabel,
  canCreate,
  monthDropdown,
}: {
  data: BudgetsPageData;
  walletId: string;
  monthKey: MonthKey;
  monthLabel: string;

  // Měsíc pro větu jako v nadpisu: „červen“, u jiného roku „červen 2025“.
  titleMonthLabel: string;

  // Starší měsíce rozpočty jen ukazují, založit a převést jde v posledních 12.
  canCreate: boolean;
  monthDropdown: ReactNode;
}) {
  const dialog = useDialog();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const carryOver = useServerAction();
  const [carryOverItemId, setCarryOverItemId] = useState<string | null>(null);

  const openCreate = () => setIsModalOpen(true);

  const handleCarryOver = async (item: BudgetCarryOverItem) => {
    setCarryOverItemId(item.id);

    await carryOver.run(() => carryOverBudget(walletId, item.id, monthKey), {
      errorTitle: "Rozpočet se nepodařilo převést",
      onSuccess: async ({ skippedCategoryNames }) => {
        if (skippedCategoryNames.length > 0) {
          await dialog.alert({
            title: "Rozpočet je převedený",
            description: `Rozpočet „${item.name}“ je převedený, archivované kategorie se ale nepřevedly: ${skippedCategoryNames.join(", ")}.`,
          });
        }
      },
    });
  };

  return (
    <>
      <PageHeader
        title="Rozpočty"
        titleMonth={monthDropdown}
        rightContent={
          <PageActions>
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

      {data.budgets.length > 0 ? (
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
        <BudgerEmptyState
          title={`Žádné rozpočty na ${titleMonthLabel}`}
          description={
            canCreate
              ? "Rozpočet ti ukáže, kolik můžeš v měsíci ještě utratit."
              : "V tomto měsíci žádný rozpočet nebyl. Nový rozpočet jde založit jen v posledních 12 měsících."
          }
        />
      )}

      {canCreate && (
        <>
          <BudgetCarryOverList
            monthLabel={data.carryOver.monthLabel}
            items={data.carryOver.items}
            onCarryOver={handleCarryOver}
            pendingId={carryOver.isPending ? carryOverItemId : null}
          />

          <FloatingActionButton
            actions={[{ id: "create", label: "Nový rozpočet", icon: "target" }]}
            onAction={openCreate}
          />
        </>
      )}

      {isModalOpen && (
        <BudgetModal
          key={monthKey}
          isOpen
          onClose={() => setIsModalOpen(false)}
          categories={data.categories}
          walletId={walletId}
          monthKey={monthKey}
          monthLabel={monthLabel}
        />
      )}
    </>
  );
}
