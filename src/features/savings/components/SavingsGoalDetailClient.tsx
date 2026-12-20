"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { Edit2, Minus, PiggyBank, Plus } from "lucide-react";

import { useDialog } from "@/components/modals/DialogProvider";
import EmptyState from "@/components/ui/EmptyState";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton, PageActions } from "@/components/ui/PageActions";
import PageHeader from "@/components/ui/PageHeader";
import PinButton from "@/components/ui/PinButton";
import { formatCurrency } from "@/lib/formatters";
import type { SavingsMovementType } from "@/lib/transaction-type";
import { pauseRecurringTransaction } from "@/features/recurring-transactions/actions";

import {
  deleteSavingsGoal,
  deleteSavingsMovement,
  setSavingsGoalPinned,
} from "../actions";
import type { SavingsContributionItem, SavingsGoalDetailData } from "../types";

import ContributionModal from "./ContributionModal";
import CreateSavingsGoalModal from "./CreateSavingsGoalModal";
import SavingsContributionList from "./SavingsContributionList";
import SavingsGoalHistoryCard from "./SavingsGoalHistoryCard";
import GoalRecurringDepositLink from "./GoalRecurringDepositLink";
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

  // Předvyplněná částka nového pohybu („Použít peníze“, SAV-9).
  const [newMovementAmount, setNewMovementAmount] = useState<
    number | undefined
  >(undefined);

  const [isPinPending, startPinTransition] = useTransition();

  const router = useRouter();

  const [, startDeleteTransition] = useTransition();

  /*
   * Smazání cíle z okna úpravy (rozhodnutí 27). Smazání i přechod na
   * Spoření běží v jednom přechodu, aby se mezitím neukázala stránka
   * „nenalezeno“ smazaného cíle.
   */
  const handleDeleteGoal = async () => {
    /*
     * Cíl s penězi (SAV-3): peníze se nejdřív vyberou zpět, jako při
     * zrušení spořicího účtu. Vklady a výběry zůstanou v historii.
     */
    const hasSavings = goal.currentAmount > 0;

    const confirmed = await dialog.confirm({
      title: "Smazat cíl spoření?",
      description: hasSavings
        ? `V cíli je naspořeno ${formatCurrency(goal.currentAmount)}. Před smazáním se vyberou zpět mezi volné peníze peněženky (výběr s dnešním datem). Vklady a výběry cíle zůstanou v historii transakcí.`
        : "Cíl zmizí ze Spoření. Jeho vklady a výběry zůstanou v historii transakcí.",
      tone: "danger",
      confirmLabel: hasSavings ? "Vybrat peníze a smazat" : "Smazat cíl",
      cancelLabel: "Ponechat cíl",
    });

    if (!confirmed) {
      return;
    }

    startDeleteTransition(async () => {
      const result = await deleteSavingsGoal(walletId, goal.id, hasSavings);

      if (!result.ok) {
        await dialog.alert({
          title: "Cíl se nepodařilo smazat",
          description: result.error,
          tone: "danger",
        });

        return;
      }

      setIsGoalModalOpen(false);
      router.replace(`/${walletId}/sporeni`);
    });
  };

  // Aktivní pravidelné vklady cíle (SAV-6) – po splnění jdou pozastavit.
  const activeDeposits = goal.recurringDeposits.filter(
    (deposit) => deposit.status === "ACTIVE",
  );

  // Pozastavení všech aktivních pravidelných vkladů splněného cíle.
  const pauseRecurringDeposits = async () => {
    for (const deposit of activeDeposits) {
      const result = await pauseRecurringTransaction(walletId, deposit.id);

      if (!result.ok) {
        await dialog.alert({
          title:
            activeDeposits.length === 1
              ? "Pravidelný vklad se nepodařilo pozastavit"
              : "Pravidelné vklady se nepodařilo pozastavit",
          description: result.error,
          tone: "danger",
        });

        // Už pozastavené vklady se ukážou po obnovení stránky.
        break;
      }
    }

    router.refresh();
  };

  const openNewMovement = (type: SavingsMovementType, amount?: number) => {
    setMovementToEdit(null);
    setNewMovementType(type);
    setNewMovementAmount(amount);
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

  // Vrací, zda se smazalo – okno úpravy se pak zavře.
  const handleDeleteMovement = async (movementId: string): Promise<boolean> => {
    const confirmed = await dialog.confirm({
      title: "Smazat záznam?",
      description: "Vklad nebo výběr bude trvale odstraněn.",
      tone: "danger",
      confirmLabel: "Smazat záznam",
      cancelLabel: "Ponechat záznam",
    });

    if (!confirmed) {
      return false;
    }

    const result = await deleteSavingsMovement(walletId, movementId);

    if (!result.ok) {
      await dialog.alert({
        title: "Záznam se nepodařilo smazat",
        description: result.error,
        tone: "danger",
      });

      return false;
    }

    return true;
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
              iconOnlyOnMobile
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

      <SavingsGoalOverview
        goal={goal}
        forecast={data.forecast}
        nextSteps={{
          // Výběr všeho předvyplněný; uživatel ho ještě potvrdí v okně.
          onUseMoney: () => openNewMovement("withdrawal", goal.currentAmount),
          onRaiseTarget: () => setIsGoalModalOpen(true),
          onDelete: handleDeleteGoal,

          // Pravidelné vklady po splnění pokračují; jdou tu pozastavit (SAV-6).
          pauseRecurringDeposits:
            activeDeposits.length > 0
              ? {
                  count: activeDeposits.length,
                  onPause: pauseRecurringDeposits,
                }
              : undefined,
        }}
        amountAddon={
          <GoalRecurringDepositLink
            walletId={walletId}
            deposits={goal.recurringDeposits}
          />
        }
      />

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
          />
        ) : (
          <EmptyState
            variant="card"
            icon={PiggyBank}
            title="Zatím žádné vklady ani výběry"
            description="Přidej první vklad a sleduj, jak se k cíli blížíš."
          />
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
        onDelete={handleDeleteGoal}
      />

      <ContributionModal
        isOpen={isMovementModalOpen}
        onClose={closeMovementModal}
        walletId={walletId}
        goalId={goal.id}
        movementType={newMovementType}
        initialAmount={movementToEdit ? undefined : newMovementAmount}
        contributionToEdit={movementToEdit}
        onDelete={
          movementToEdit
            ? async () => {
                if (await handleDeleteMovement(movementToEdit.id)) {
                  closeMovementModal();
                }
              }
            : undefined
        }
      />
    </>
  );
}
