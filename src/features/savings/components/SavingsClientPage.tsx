"use client";

import React, {
  useEffect,
  useState,
} from "react";

import {
  Edit2,
  PiggyBank,
  Trash2,
} from "lucide-react";

import FloatingActionButton from "@/components/ui/FloatingActionButton";
import BudgerEmptyState from "@/components/ui/BudgerEmptyState";

import SavingsContributionList from "./SavingsContributionList";
import SavingsSummary from "./SavingsSummary";
import CreateSavingsGoalModal from "./CreateSavingsGoalModal";
import ContributionModal from "./ContributionModal";

import {
  SavingsContributionItem,
  SavingsPageData,
} from "../types";

import {
  deleteContribution,
  deleteSavingsGoal,
} from "../actions";

import type {
  MonthKey,
} from "@/lib/history/period";

import { cn } from "@/lib/utils";

export default function SavingsClientPage({
  data,
  walletId,
  monthKey,
  monthLabel,
}: {
  data: SavingsPageData[];
  walletId: string;
  monthKey: MonthKey;
  monthLabel: string;
}) {
  const [
    activeIndex,
    setActiveIndex,
  ] = useState(0);

  const [
    isGoalModalOpen,
    setIsGoalModalOpen,
  ] = useState(false);

  const [
    goalToEdit,
    setGoalToEdit,
  ] =
    useState<
      SavingsPageData["goal"] | null
    >(null);

  const [
    isContributionModalOpen,
    setIsContributionModalOpen,
  ] = useState(false);

  const [
    contributionToEdit,
    setContributionToEdit,
  ] =
    useState<
      SavingsContributionItem | null
    >(null);

  /*
   * Keep the active index valid after deletion
   * or after server data changes.
   */
  useEffect(() => {
    if (data.length === 0) {
      setActiveIndex(0);
      return;
    }

    setActiveIndex((current) =>
      Math.min(
        current,
        data.length - 1,
      ),
    );
  }, [data.length]);

  const handleFabAction = (
    actionId: string,
  ) => {
    if (
      actionId ===
      "create-saving-goal"
    ) {
      setGoalToEdit(null);
      setIsGoalModalOpen(true);

      return;
    }

    if (
      actionId ===
      "add-contribution"
    ) {
      setContributionToEdit(null);
      setIsContributionModalOpen(true);
    }
  };

  const handleNext = () => {
    setActiveIndex((current) =>
      Math.min(
        current + 1,
        data.length - 1,
      ),
    );
  };

  const handlePrev = () => {
    setActiveIndex((current) =>
      Math.max(
        current - 1,
        0,
      ),
    );
  };

  const handleDeleteGoal = async (
    goalId: string,
  ) => {
    const confirmed = confirm(
      "Opravdu chcete smazat tento cíl a všechny jeho vklady?",
    );

    if (!confirmed) {
      return;
    }

    try {
      await deleteSavingsGoal(
        walletId,
        goalId,
      );
    } catch {
      alert(
        "Došlo k chybě při mazání cíle.",
      );
    }
  };

  const handleDeleteContribution =
    async (
      contributionId: string,
    ) => {
      const confirmed = confirm(
        "Opravdu chcete tento vklad smazat?",
      );

      if (!confirmed) {
        return;
      }

      try {
        await deleteContribution(
          walletId,
          contributionId,
        );
      } catch {
        alert(
          "Došlo k chybě při mazání vkladu.",
        );
      }
    };

  const closeGoalModal = () => {
    setIsGoalModalOpen(false);
    setGoalToEdit(null);
  };

  const closeContributionModal = () => {
    setIsContributionModalOpen(false);
    setContributionToEdit(null);
  };

  if (data.length === 0) {
    return (
      <>
        <div className="mx-auto flex w-full max-w-7xl flex-col">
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

  const currentData =
    data[activeIndex];

  return (
    <>
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 mb-12">
        {/* Goal controls */}
        <div className="flex items-center justify-end gap-2 px-2">
          <button
            type="button"
            onClick={() => {
              setGoalToEdit(
                currentData.goal,
              );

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
            onClick={() =>
              handleDeleteGoal(
                currentData.goal.id,
              )
            }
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
          hasNext={
            activeIndex <
            data.length - 1
          }
          hasPrev={activeIndex > 0}
        />

        {currentData.groups.length > 0 ? (
          <SavingsContributionList
            groups={currentData.groups}
            onEditContribution={(item) => {
              setContributionToEdit(item);

              setIsContributionModalOpen(
                true,
              );
            }}
            onDeleteContribution={
              handleDeleteContribution
            }
          />
        ) : (
          <div className="mt-4 rounded-3xl bg-surface-subtle px-6 py-8 text-center">
            <div className="mx-auto mb-3 flex size-11 items-center justify-center rounded-3xl bg-success-subtle text-success">
              <PiggyBank size={21} />
            </div>

            <p className="font-bold text-foreground">
              Žádné vklady v tomto měsíci
            </p>

            <p className="mt-1 text-sm font-medium text-foreground-muted">
              Pro období {monthLabel} nebyl zaznamenán žádný vklad.
            </p>
          </div>
        )}
      </div>

      <FloatingActionButton
        actions={[
          {
            id: "add-contribution",
            label: "Přidat vklad",
            icon: "plus",
          },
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
        isOpen={
          isContributionModalOpen
        }
        onClose={
          closeContributionModal
        }
        walletId={walletId}
        goalId={
          currentData.goal.id
        }
        monthKey={monthKey}
        contributionToEdit={
          contributionToEdit
        }
      />
    </>
  );
}