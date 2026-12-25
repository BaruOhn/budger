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
import { pauseRecurringTransaction } from "@/features/recurring-transactions/actions";
import { formatCurrency } from "@/lib/formatters";
import type { SavingsMovementType } from "@/lib/transaction-type";

import {
  deleteSavingsGoal,
  deleteSavingsMovement,
  setSavingsGoalPinned,
} from "../actions";
import type { SavingsContributionItem, SavingsGoalDetailData } from "../types";
import ContributionModal from "./ContributionModal";
import GoalRecurringDepositLink from "./GoalRecurringDepositLink";
import SavingsContributionList from "./SavingsContributionList";
import SavingsGoalHistoryCard from "./SavingsGoalHistoryCard";
import SavingsGoalModal from "./SavingsGoalModal";
import SavingsGoalOverview from "./SavingsGoalOverview";

/**
 * Vykreslí detail cíle spoření: hlavičku s připnutím, úpravou a akcemi
 * vklad a výběr, kruh plnění s řádkem stavu, graf vývoje a vklady
 * a výběry po měsících.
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
  const router = useRouter();
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
  const [newMovementType, setNewMovementType] =
    useState<SavingsMovementType>("deposit");
  const [movementToEdit, setMovementToEdit] =
    useState<SavingsContributionItem | null>(null);
  // Předvyplněná částka výběru u akce „Použít peníze“.
  const [newMovementAmount, setNewMovementAmount] = useState<
    number | undefined
  >(undefined);
  const [isPinPending, startPinTransition] = useTransition();
  const [, startDeleteTransition] = useTransition();
  // Aktivní pravidelné vklady nabídneme u splněného cíle pozastavit.
  const activeDeposits = goal.recurringDeposits.filter(
    (deposit) => deposit.status === "ACTIVE",
  );

  /*
   * Smazání i přechod na Spoření spustíme v jednom přechodu, aby se mezitím
   * neukázala stránka „nenalezeno“ smazaného cíle.
   */
  const handleDeleteGoal = async () => {
    // Peníze z cíle nejdřív vybereme zpět jako při zrušení spořicího účtu.
    const hasSavings = goal.currentAmount > 0;

    const confirmed = await dialog.confirm({
      title: "Smazat cíl spoření?",
      description: hasSavings
        ? `V cíli je naspořeno ${formatCurrency(goal.currentAmount)}. Při smazání se vrátí do zůstatku peněženky jako výběr s dnešním datem. Vklady a výběry cíle zůstanou v historii transakcí.`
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
        });

        return;
      }

      setIsGoalModalOpen(false);
      router.replace(`/${walletId}/sporeni`);
    });
  };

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
        });

        // Další vklady už nepozastavujeme, ty pozastavené před chybou ukáže obnovení stránky.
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

  // Připnutý může být jen jeden cíl, ostatní odepne server.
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
        });
      }
    });
  };

  // Vrátíme, jestli se pohyb smazal, okno úpravy se pak zavře.
  const handleDeleteMovement = async (movementId: string): Promise<boolean> => {
    const confirmed = await dialog.confirm({
      title: "Smazat záznam?",
      description: "Vklad nebo výběr po smazání už nepůjde obnovit.",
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
          // Výběr všeho předvyplníme, uživatel ho ještě potvrdí v okně.
          onUseMoney: () => openNewMovement("withdrawal", goal.currentAmount),
          onRaiseTarget: () => setIsGoalModalOpen(true),
          onDelete: handleDeleteGoal,
          // Pravidelné vklady po splnění pokračují, dokud je uživatel nepozastaví.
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

      {/* Graf bez pohybů neukazujeme, byly by v něm jen nuly. */}
      {data.groups.length > 0 && (
        <SavingsGoalHistoryCard
          history={data.history}
          targetAmount={goal.targetAmount}
          color={goal.color}
        />
      )}

      {/* Sekce nemá viditelný nadpis, název proto dáme čtečkám. */}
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

      <SavingsGoalModal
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
