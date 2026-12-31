"use client";

import { useState } from "react";
import { Plus, Target } from "lucide-react";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import { PageActionButton } from "@/components/ui/PageActions";
import {
  CARD_EDGE_INDENT,
  PAGE_GUTTER_RIGHT,
} from "@/components/ui/page-gutter";
import Strong from "@/components/ui/Strong";
import { TEXT } from "@/components/ui/typography";
import { roundMoneyAmount } from "@/lib/amount";
import { formatCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import type { SavingsPageData } from "../types";
import SavingsGoalListItem from "./SavingsGoalListItem";
import SavingsGoalModal from "./SavingsGoalModal";
import SavingsMovementModal from "./SavingsMovementModal";
import SavingsPageHeader from "./SavingsPageHeader";

/**
 * Vykreslí záložku Cíle stránky Spoření s dlaždicemi všech cílů.
 *
 * Vklad jde přidat rovnou odsud, cíl uživatel vybere v okně. Výběry, úpravy
 * pohybů, graf i úprava a smazání cíle jsou v detailu cíle.
 */
export default function SavingsClientPage({
  data,
  walletId,
}: {
  data: SavingsPageData;
  walletId: string;
}) {
  const { goals, savedThisMonth, pinnedGoalId } = data;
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
          <p
            className={cn(TEXT.text, "text-foreground-muted", CARD_EDGE_INDENT)}
          >
            Ve všech cílech je naspořeno{" "}
            <Strong>{formatCurrency(totalSaved)}</Strong>.
            {/* Odložené peníze ukazujeme tady, do rozpočtů ani výdajů nepatří. */}
            {savedThisMonth > 0 && (
              <>
                {" "}
                Tento měsíc přibylo{" "}
                <Strong className="text-success">
                  {formatCurrency(savedThisMonth)}
                </Strong>
                .
              </>
            )}
            {savedThisMonth < 0 && (
              <>
                {" "}
                Tento měsíc bylo vybráno{" "}
                <Strong>{formatCurrency(-savedThisMonth)}</Strong>.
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
              isPinned={entry.goal.id === pinnedGoalId}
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

      {isGoalModalOpen && (
        <SavingsGoalModal
          onClose={() => setIsGoalModalOpen(false)}
          walletId={walletId}
          goalToEdit={null}
        />
      )}

      {isDepositModalOpen && (
        <SavingsMovementModal
          onClose={() => setIsDepositModalOpen(false)}
          walletId={walletId}
          goals={goalList}
          movementType="deposit"
        />
      )}
    </>
  );
}
