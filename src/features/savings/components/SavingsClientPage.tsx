"use client";

import { useState, useTransition } from "react";

import { Target } from "lucide-react";

import { useDialog } from "@/components/modals/DialogProvider";
import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton, PageActions } from "@/components/ui/PageActions";
import PageHeader from "@/components/ui/PageHeader";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import { formatCurrency } from "@/lib/formatters";
import { roundMoneyAmount } from "@/lib/amount";
import { cn } from "@/lib/utils";

import { deleteSavingsGoal, setSavingsGoalPinned } from "../actions";
import type { SavingsGoal, SavingsGoalListEntry } from "../types";

import CreateSavingsGoalModal from "./CreateSavingsGoalModal";
import SavingsGoalListItem from "./SavingsGoalListItem";

/**
 * Stránka Spoření: dlaždice všech cílů (rozhodnutí 23, místo přepínání
 * jednoho cíle šipkami; dlaždice s kruhem odlišují cíle od rozpočtů).
 * Vklady, výběry a graf jsou v detailu cíle.
 */
export default function SavingsClientPage({
  goals,
  walletId,
}: {
  goals: SavingsGoalListEntry[];
  walletId: string;
}) {
  const dialog = useDialog();

  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);

  const [goalToEdit, setGoalToEdit] = useState<SavingsGoal | null>(null);

  const [pinPendingId, setPinPendingId] = useState<string | null>(null);

  const [, startPinTransition] = useTransition();

  const totalSaved = roundMoneyAmount(
    goals.reduce((sum, entry) => sum + entry.goal.currentAmount, 0),
  );

  const openCreate = () => {
    setGoalToEdit(null);
    setIsGoalModalOpen(true);
  };

  const openEdit = (goal: SavingsGoal) => {
    setGoalToEdit(goal);
    setIsGoalModalOpen(true);
  };

  const closeGoalModal = () => {
    setIsGoalModalOpen(false);
    setGoalToEdit(null);
  };

  const handleDelete = async (goal: SavingsGoal) => {
    const confirmed = await dialog.confirm({
      title: "Smazat cíl spoření?",
      description:
        "Smaže se cíl i všechny jeho vklady a výběry. Naspořená částka se vrátí mezi volné peníze peněženky.",
      tone: "danger",
      confirmLabel: "Smazat cíl",
      cancelLabel: "Ponechat cíl",
    });

    if (!confirmed) {
      return;
    }

    const result = await deleteSavingsGoal(walletId, goal.id);

    if (!result.ok) {
      await dialog.alert({
        title: "Cíl se nepodařilo smazat",
        description: result.error,
        tone: "danger",
      });
    }
  };

  // Připnutí cíle na Přehled (rozhodnutí 20); jiný cíl se odepne.
  const togglePin = (goal: SavingsGoal) => {
    setPinPendingId(goal.id);

    startPinTransition(async () => {
      const result = await setSavingsGoalPinned(
        walletId,
        goal.id,
        !goal.pinned,
      );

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

  return (
    <>
      <PageHeader
        title="Spoření"
        rightContent={
          <PageActions>
            <PageActionButton icon={Target} onClick={openCreate}>
              Nový cíl
            </PageActionButton>
          </PageActions>
        }
      >
        {/* Souhrn bez počtu cílů – „ve 2 cílech“ / „v 5 cílech“ by se skloňovalo. */}
        {goals.length > 0 && (
          <p className="text-base font-bold text-foreground-muted">
            Ve všech cílech je naspořeno{" "}
            <strong className="font-black text-foreground">
              {formatCurrency(totalSaved)}
            </strong>
            .
          </p>
        )}
      </PageHeader>

      {goals.length > 0 ? (
        <div
          className={cn(
            "grid gap-4 sm:grid-cols-2 xl:grid-cols-3",
            // Mřížka karet má okraj vpravo jako dlaždice Přehledu.
            PAGE_GUTTER_RIGHT,
          )}
        >
          {goals.map((entry) => (
            <SavingsGoalListItem
              key={entry.goal.id}
              entry={entry}
              walletId={walletId}
              onEdit={() => openEdit(entry.goal)}
              onDelete={() => handleDelete(entry.goal)}
              onTogglePin={() => togglePin(entry.goal)}
              isPinPending={pinPendingId === entry.goal.id}
            />
          ))}
        </div>
      ) : (
        <div className="w-full">
          <BudgerEmptyState
            title="Zatím nespoříš"
            description="Vytvoř si svůj první spořicí cíl a začni šetřit, na co chceš."
          />
        </div>
      )}

      <FloatingActionButton
        actions={[
          {
            id: "create-saving-goal",
            label: "Nový cíl spoření",
            icon: "target",
          },
        ]}
        onAction={openCreate}
      />

      <CreateSavingsGoalModal
        isOpen={isGoalModalOpen}
        onClose={closeGoalModal}
        walletId={walletId}
        goalToEdit={goalToEdit}
      />
    </>
  );
}
