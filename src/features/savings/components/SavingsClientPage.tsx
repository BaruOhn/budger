"use client";

import { useState, useTransition, type ReactNode } from "react";

import { Edit2, Minus, PiggyBank, Plus, Target, Trash2 } from "lucide-react";

import { useDialog } from "@/components/modals/DialogProvider";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import { PageActionButton, PageActions } from "@/components/ui/PageActions";
import PageHeader from "@/components/ui/PageHeader";
import PinButton from "@/components/ui/PinButton";

import SavingsContributionList from "./SavingsContributionList";
import SavingsSummary from "./SavingsSummary";
import CreateSavingsGoalModal from "./CreateSavingsGoalModal";
import ContributionModal from "./ContributionModal";

import { SavingsContributionItem, SavingsPageData } from "../types";

import {
  deleteSavingsGoal,
  deleteSavingsMovement,
  setSavingsGoalPinned,
} from "../actions";

import type { SavingsMovementType } from "@/lib/transaction-type";

import type { MonthKey } from "@/lib/history/period";

import { cn } from "@/lib/utils";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";

export default function SavingsClientPage({
  data,
  walletId,
  monthKey,
  monthLabel,
  monthDropdown,
}: {
  data: SavingsPageData[];
  walletId: string;
  monthKey: MonthKey;
  monthLabel: string;

  // Výběr měsíce vedle nadpisu (vykresluje ho server).
  monthDropdown: ReactNode;
}) {
  const dialog = useDialog();

  const [activeIndex, setActiveIndex] = useState(0);

  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);

  const [goalToEdit, setGoalToEdit] = useState<SavingsPageData["goal"] | null>(
    null,
  );

  const [isContributionModalOpen, setIsContributionModalOpen] = useState(false);

  const [contributionToEdit, setContributionToEdit] =
    useState<SavingsContributionItem | null>(null);

  // Vklad, nebo výběr – podle položky zvolené v menu.
  const [newMovementType, setNewMovementType] =
    useState<SavingsMovementType>("deposit");

  const resolvedActiveIndex =
    data.length > 0 ? Math.min(activeIndex, data.length - 1) : 0;

  const handleFabAction = (actionId: string) => {
    if (actionId === "create-saving-goal") {
      setGoalToEdit(null);
      setIsGoalModalOpen(true);

      return;
    }

    if (actionId === "add-contribution" || actionId === "add-withdrawal") {
      setContributionToEdit(null);
      setNewMovementType(
        actionId === "add-contribution" ? "deposit" : "withdrawal",
      );
      setIsContributionModalOpen(true);
    }
  };

  const handleNext = () => {
    setActiveIndex(Math.min(resolvedActiveIndex + 1, data.length - 1));
  };

  const handlePrev = () => {
    setActiveIndex(Math.max(resolvedActiveIndex - 1, 0));
  };

  const handleDeleteGoal = async (goalId: string) => {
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

    const result = await deleteSavingsGoal(walletId, goalId);

    if (!result.ok) {
      await dialog.alert({
        title: "Cíl se nepodařilo smazat",
        description: result.error,
        tone: "danger",
      });

      return;
    }

    const nextDataLength = data.length - 1;

    setActiveIndex(
      Math.min(resolvedActiveIndex, Math.max(nextDataLength - 1, 0)),
    );
  };

  const handleDeleteContribution = async (contributionId: string) => {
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

    const result = await deleteSavingsMovement(walletId, contributionId);

    if (!result.ok) {
      await dialog.alert({
        title: "Záznam se nepodařilo smazat",
        description: result.error,
        tone: "danger",
      });
    }
  };

  const [isPinPending, startPinTransition] = useTransition();

  // Připnutí cíle na Přehled (rozhodnutí 20); jiný cíl se odepne.
  const togglePin = (goalId: string, pinned: boolean) => {
    startPinTransition(async () => {
      const result = await setSavingsGoalPinned(walletId, goalId, !pinned);

      if (!result.ok) {
        await dialog.alert({
          title: "Připnutí se nepodařilo změnit",
          description: result.error,
          tone: "danger",
        });
      }
    });
  };

  const closeGoalModal = () => {
    setIsGoalModalOpen(false);
    setGoalToEdit(null);
  };

  const closeContributionModal = () => {
    setIsContributionModalOpen(false);
    setContributionToEdit(null);
  };

  const hasGoals = data.length > 0;

  // Akce v řádku nadpisu; bez cíle jde jen založit nový.
  const header = (
    <PageHeader
      title="Spoření"
      titleAddon={monthDropdown}
      rightContent={
        <PageActions>
          {hasGoals && (
            <PageActionButton
              icon={Minus}
              variant="secondary"
              onClick={() => handleFabAction("add-withdrawal")}
            >
              Vybrat peníze
            </PageActionButton>
          )}

          <PageActionButton
            icon={Target}
            variant={hasGoals ? "secondary" : "primary"}
            onClick={() => handleFabAction("create-saving-goal")}
          >
            Nový cíl
          </PageActionButton>

          {hasGoals && (
            <PageActionButton
              icon={Plus}
              onClick={() => handleFabAction("add-contribution")}
            >
              Přidat vklad
            </PageActionButton>
          )}
        </PageActions>
      }
    />
  );

  if (!hasGoals) {
    return (
      <>
        {header}

        <div className="flex w-full flex-col">
          <BudgerEmptyState
            title="Zatím nespoříte"
            description="Vytvoř si svůj první spořicí cíl a začni šetřit na co chceš."
          />
        </div>

        <FloatingActionButton
          actions={[
            {
              id: "create-saving-goal",
              label: "Nový cíl spoření",
              icon: "target",
            },
          ]}
          onAction={handleFabAction}
        />

        <CreateSavingsGoalModal
          isOpen={isGoalModalOpen}
          onClose={closeGoalModal}
          walletId={walletId}
          monthKey={monthKey}
        />
      </>
    );
  }

  const currentData = data[resolvedActiveIndex];

  return (
    <>
      {header}

      <div className="mb-12 flex w-full flex-col gap-6">
        {/* Goal controls */}
        {/* Tlačítka cíle nemají sahat k okraji. */}
        <div
          className={cn(
            "flex items-center justify-end gap-2",
            PAGE_GUTTER_RIGHT,
          )}
        >
          <PinButton
            pinned={currentData.goal.pinned}
            itemName={`cíl ${currentData.goal.name}`}
            disabled={isPinPending}
            onToggle={() =>
              togglePin(currentData.goal.id, currentData.goal.pinned)
            }
          />

          <button
            type="button"
            onClick={() => {
              setGoalToEdit(currentData.goal);

              setIsGoalModalOpen(true);
            }}
            className={cn(
              "flex size-10 items-center justify-center",
              "rounded-3xl",
              "border border-border",
              "bg-surface",
              "text-foreground-muted",
              "transition-colors",
              "hover:bg-primary-subtle",
              "hover:text-primary",
            )}
            aria-label={`Upravit cíl ${currentData.goal.name}`}
            title="Upravit cíl"
          >
            <Edit2 size={16} />
          </button>

          <button
            type="button"
            onClick={() => handleDeleteGoal(currentData.goal.id)}
            className={cn(
              "flex size-10 items-center justify-center",
              "rounded-3xl",
              "border border-border",
              "bg-surface",
              "text-foreground-muted",
              "transition-colors",
              "hover:border-danger/20",
              "hover:bg-danger-subtle",
              "hover:text-danger",
            )}
            aria-label={`Smazat cíl ${currentData.goal.name}`}
            title="Smazat cíl"
          >
            <Trash2 size={16} />
          </button>
        </div>

        <SavingsSummary
          goal={currentData.goal}
          onNext={handleNext}
          onPrev={handlePrev}
          hasNext={resolvedActiveIndex < data.length - 1}
          hasPrev={resolvedActiveIndex > 0}
        />

        {currentData.groups.length > 0 ? (
          <SavingsContributionList
            groups={currentData.groups}
            onEditContribution={(item) => {
              setContributionToEdit(item);

              setIsContributionModalOpen(true);
            }}
            onDeleteContribution={handleDeleteContribution}
          />
        ) : (
          <div className="mt-4 rounded-l-3xl bg-surface-subtle px-6 py-8 text-center">
            <div className="mx-auto mb-3 flex size-11 items-center justify-center rounded-3xl bg-success-subtle text-success">
              <PiggyBank size={21} />
            </div>

            <p className="font-bold text-foreground">
              Žádné vklady ani výběry v tomto měsíci
            </p>

            <p className="mt-1 text-sm font-medium text-foreground-muted">
              Pro období {monthLabel} nebyl zaznamenán žádný vklad ani výběr.
            </p>
          </div>
        )}
      </div>

      <FloatingActionButton
        actions={[
          { id: "add-contribution", label: "Přidat vklad", icon: "plus" },
          { id: "add-withdrawal", label: "Vybrat peníze", icon: "minus" },
          {
            id: "create-saving-goal",
            label: "Nový cíl spoření",
            icon: "target",
          },
        ]}
        onAction={handleFabAction}
      />

      <CreateSavingsGoalModal
        isOpen={isGoalModalOpen}
        onClose={closeGoalModal}
        walletId={walletId}
        monthKey={monthKey}
        goalToEdit={goalToEdit}
      />

      <ContributionModal
        isOpen={isContributionModalOpen}
        onClose={closeContributionModal}
        walletId={walletId}
        goalId={currentData.goal.id}
        monthKey={monthKey}
        movementType={newMovementType}
        contributionToEdit={contributionToEdit}
      />
    </>
  );
}
