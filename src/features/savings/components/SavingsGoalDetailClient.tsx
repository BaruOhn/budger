"use client";

import { useState, useTransition } from "react";

import { Edit2, Minus, PiggyBank, Plus } from "lucide-react";

import { useDialog } from "@/components/modals/DialogProvider";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton, PageActions } from "@/components/ui/PageActions";
import PageHeader from "@/components/ui/PageHeader";
import PinButton from "@/components/ui/PinButton";
import type { SavingsMovementType } from "@/lib/transaction-type";

import { deleteSavingsMovement, setSavingsGoalPinned } from "../actions";
import type { SavingsContributionItem, SavingsGoalDetailData } from "../types";

import ContributionModal from "./ContributionModal";
import CreateSavingsGoalModal from "./CreateSavingsGoalModal";
import SavingsContributionList from "./SavingsContributionList";
import SavingsGoalHistoryCard from "./SavingsGoalHistoryCard";
import SavingsGoalOverview from "./SavingsGoalOverview";

/**
 * Detail cíle spoření (rozhodnutí 23): hlavička se zpětným odkazem,
 * připnutím, úpravou a akcemi vklad / výběr, kruh plnění s řádkem stavu
 * a časová osa vkladů a výběrů po měsících (podle předlohy uživatelky).
 */
export default function SavingsGoalDetailClient({
  walletId,
  data,
}: {
  walletId: string;
  data: SavingsGoalDetailData;
}) {
  const { goal } = data;

  const dialog = useDialog();

  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);

  const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);

  // Vklad, nebo výběr – podle zvolené akce.
  const [newMovementType, setNewMovementType] =
    useState<SavingsMovementType>("deposit");

  const [movementToEdit, setMovementToEdit] =
    useState<SavingsContributionItem | null>(null);

  const [isPinPending, startPinTransition] = useTransition();

  const openNewMovement = (type: SavingsMovementType) => {
    setMovementToEdit(null);
    setNewMovementType(type);
    setIsMovementModalOpen(true);
  };

  const closeMovementModal = () => {
    setIsMovementModalOpen(false);
    setMovementToEdit(null);
  };

  // Připnutí cíle na Přehled (rozhodnutí 20); jiný cíl se odepne.
  const togglePin = () => {
    startPinTransition(async () => {
      const result = await setSavingsGoalPinned(
        walletId,
        goal.id,
        !goal.pinned,
      );

      if (!result.ok) {
        await dialog.alert({
          title: "Připnutí se nepodařilo změnit",
          description: result.error,
          tone: "danger",
        });
      }
    });
  };

  const handleDeleteMovement = async (movementId: string) => {
    const confirmed = await dialog.confirm({
      title: "Smazat záznam?",
      description: "Vklad nebo výběr bude trvale odstraněn.",
      tone: "danger",
      confirmLabel: "Smazat záznam",
      cancelLabel: "Ponechat záznam",
    });

    if (!confirmed) {
      return;
    }

    const result = await deleteSavingsMovement(walletId, movementId);

    if (!result.ok) {
      await dialog.alert({
        title: "Záznam se nepodařilo smazat",
        description: result.error,
        tone: "danger",
      });
    }
  };

  return (
    <>
      <PageHeader
        title={goal.name}
        back={{ href: `/${walletId}/sporeni`, label: "Zpět na Spoření" }}
        rightContent={
          <PageActions>
            <PinButton
              pinned={goal.pinned}
              itemName={`cíl ${goal.name}`}
              disabled={isPinPending}
              onToggle={togglePin}
            />

            <PageActionButton
              icon={Edit2}
              variant="secondary"
              onClick={() => setIsGoalModalOpen(true)}
            >
              Upravit
            </PageActionButton>

            <PageActionButton
              icon={Minus}
              variant="secondary"
              onClick={() => openNewMovement("withdrawal")}
            >
              Vybrat peníze
            </PageActionButton>

            <PageActionButton
              icon={Plus}
              onClick={() => openNewMovement("deposit")}
            >
              Přidat vklad
            </PageActionButton>
          </PageActions>
        }
      />

      <SavingsGoalOverview goal={goal} forecast={data.forecast} />

      {/* Graf vývoje nad seznamem vkladů (přání uživatelky); bez pohybů
          by ukazoval jen nuly. */}
      {data.groups.length > 0 && (
        <SavingsGoalHistoryCard
          history={data.history}
          targetAmount={goal.targetAmount}
          color={goal.color}
        />
      )}

      {/* Bez viditelného nadpisu (přání uživatelky), název jen pro čtečky. */}
      <section aria-label="Vklady a výběry">
        {data.groups.length > 0 ? (
          <SavingsContributionList
            groups={data.groups}
            onEditContribution={(item) => {
              setMovementToEdit(item);
              setIsMovementModalOpen(true);
            }}
            onDeleteContribution={handleDeleteMovement}
          />
        ) : (
          <div className="rounded-l-3xl bg-surface px-6 py-8 text-center">
            <div className="mx-auto mb-3 flex size-11 items-center justify-center rounded-3xl bg-success-subtle text-success">
              <PiggyBank size={21} aria-hidden="true" />
            </div>

            <p className="font-bold text-foreground">
              Zatím žádné vklady ani výběry
            </p>

            <p className="mt-1 text-sm font-medium text-foreground-muted">
              První vklad přidáte tlačítkem Přidat vklad.
            </p>
          </div>
        )}
      </section>

      <FloatingActionButton
        actions={[
          { id: "deposit", label: "Přidat vklad", icon: "plus" },
          { id: "withdrawal", label: "Vybrat peníze", icon: "minus" },
        ]}
        onAction={(id) =>
          openNewMovement(id === "withdrawal" ? "withdrawal" : "deposit")
        }
      />

      <CreateSavingsGoalModal
        isOpen={isGoalModalOpen}
        onClose={() => setIsGoalModalOpen(false)}
        walletId={walletId}
        goalToEdit={goal}
      />

      <ContributionModal
        isOpen={isMovementModalOpen}
        onClose={closeMovementModal}
        walletId={walletId}
        goalId={goal.id}
        movementType={newMovementType}
        contributionToEdit={movementToEdit}
      />
    </>
  );
}
