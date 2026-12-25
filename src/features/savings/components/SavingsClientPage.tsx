"use client";

import { useState } from "react";
import { Plus, Target } from "lucide-react";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton } from "@/components/ui/PageActions";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import { TEXT } from "@/components/ui/typography";
import { roundMoneyAmount } from "@/lib/amount";
import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import type { SavingsGoalListEntry } from "../types";
import ContributionModal from "./ContributionModal";
import SavingsGoalListItem from "./SavingsGoalListItem";
import SavingsGoalModal from "./SavingsGoalModal";
import SavingsPageHeader from "./SavingsPageHeader";

/**
 * Vykreslí záložku Cíle stránky Spoření s dlaždicemi všech cílů.
 *
 * Vklad jde přidat rovnou odsud, cíl uživatel vybere v okně. Výběry, úpravy
 * pohybů, graf i úprava a smazání cíle jsou v detailu cíle.
 */
export default function SavingsClientPage({
  goals,
  savedThisMonth,
  walletId,
}: {
  goals: SavingsGoalListEntry[];

  // Vklady minus výběry v aktuálním měsíci.
  savedThisMonth: number;
  walletId: string;
}) {
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const goalList = goals.map((entry) => entry.goal);
  const hasGoals = goals.length > 0;
  const totalSaved = roundMoneyAmount(
    goals.reduce((sum, entry) => sum + entry.goal.currentAmount, 0),
  );

  const openCreate = () => setIsGoalModalOpen(true);

  return (
    <>
      <SavingsPageHeader
        walletId={walletId}
        goalNames={goalList.map((goal) => goal.name)}
        actions={
          <>
            <PageActionButton
              icon={Target}
              variant={hasGoals ? "secondary" : "primary"}
              onClick={openCreate}
            >
              Nový cíl
            </PageActionButton>

            {/* Tlačítko vkladu ukážeme až s prvním cílem, bez něj není kam vkládat. */}
            {hasGoals && (
              <PageActionButton
                icon={Plus}
                onClick={() => setIsDepositModalOpen(true)}
              >
                Přidat vklad
              </PageActionButton>
            )}
          </>
        }
      >
        {/* Počet cílů do souhrnu nedáváme, musel by se skloňovat. */}
        {hasGoals && (
          <p className={cn(TEXT.text, "text-foreground-muted")}>
            Ve všech cílech je naspořeno{" "}
            <strong className="font-black text-foreground">
              {formatCurrency(totalSaved)}
            </strong>
            .
            {/* Odložené peníze ukazujeme tady, do rozpočtů ani výdajů nepatří. */}
            {savedThisMonth > 0 && (
              <>
                {" "}
                Tento měsíc přibylo{" "}
                <strong className="font-black text-success">
                  {formatCurrency(savedThisMonth)}
                </strong>
                .
              </>
            )}
            {savedThisMonth < 0 && (
              <>
                {" "}
                Tento měsíc bylo vybráno{" "}
                <strong className="font-black text-foreground">
                  {formatCurrency(-savedThisMonth)}
                </strong>
                .
              </>
            )}
          </p>
        )}
      </SavingsPageHeader>

      {hasGoals ? (
        /*
         * Počet sloupců neřídíme šířkou okna, ale místem pro obsah: vejde
         * se tolik dlaždic, kolik dovolí jejich minimální šířka.
         */
        <div
          className={cn(
            "grid grid-cols-[repeat(auto-fill,minmax(min(18rem,100%),1fr))] gap-4",
            PAGE_GUTTER_RIGHT,
          )}
        >
          {goals.map((entry) => (
            <SavingsGoalListItem
              key={entry.goal.id}
              entry={entry}
              walletId={walletId}
            />
          ))}
        </div>
      ) : (
        <BudgerEmptyState
          title="Zatím nespoříš"
          description="Vytvoř si svůj první cíl spoření a začni šetřit, na co chceš."
        />
      )}

      <FloatingActionButton
        actions={[
          ...(hasGoals
            ? [{ id: "deposit", label: "Přidat vklad", icon: "plus" } as const]
            : []),
          {
            id: "create-saving-goal",
            label: "Nový cíl spoření",
            icon: "target",
          },
        ]}
        onAction={(id) =>
          id === "deposit" ? setIsDepositModalOpen(true) : openCreate()
        }
      />

      <SavingsGoalModal
        isOpen={isGoalModalOpen}
        onClose={() => setIsGoalModalOpen(false)}
        walletId={walletId}
        goalToEdit={null}
      />

      <ContributionModal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        walletId={walletId}
        goals={goalList}
        movementType="deposit"
      />
    </>
  );
}
